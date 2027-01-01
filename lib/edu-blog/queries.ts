import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import {
  EDU_BLOG_SOURCE_TYPE,
  type EduBlogIntent,
} from "@/lib/edu-blog/constants";

export type EduBlogPost = {
  id: string;
  title: string;
  slug: string;
  body: string | null;
  excerpt: string | null;
  edu_intent: EduBlogIntent | string | null;
  edu_category_id: string | null;
  next_slug: string | null;
  related_slugs: string[];
  product_ids: string[];
  published_at: string;
  updated_at: string;
};

const SELECT_COLS =
  "id, title, slug, body, excerpt, edu_intent, edu_category_id, next_slug, related_slugs, product_ids, published_at, updated_at";

/** 마이그레이션 202 미적용 환경용 */
const SELECT_COLS_LEGACY =
  "id, title, slug, body, excerpt, edu_intent, next_slug, related_slugs, product_ids, published_at, updated_at";

function isMissingEduCategoryColumn(message: string | undefined): boolean {
  return Boolean(message?.includes("edu_category_id"));
}

type PostSelectResult = {
  data: unknown[] | null;
  error: { message: string } | null;
};

/** edu_category_id 없으면 legacy select로 재시도 */
async function selectEduPosts(
  run: (cols: string) => PromiseLike<PostSelectResult>,
): Promise<PostSelectResult> {
  const first = await run(SELECT_COLS);
  if (!first.error || !isMissingEduCategoryColumn(first.error.message)) {
    return first;
  }
  return run(SELECT_COLS_LEGACY);
}

function normalizePost(row: {
  id: string;
  title: string;
  slug: string | null;
  body: string | null;
  excerpt: string | null;
  edu_intent: string | null;
  edu_category_id?: string | null;
  next_slug: string | null;
  related_slugs: string[] | null;
  product_ids: string[] | null;
  published_at: string;
  updated_at: string;
}): EduBlogPost | null {
  if (!row.slug) return null;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    body: row.body,
    excerpt: row.excerpt,
    edu_intent: row.edu_intent,
    edu_category_id: row.edu_category_id ?? null,
    next_slug: row.next_slug,
    related_slugs: row.related_slugs ?? [],
    product_ids: row.product_ids ?? [],
    published_at: row.published_at,
    updated_at: row.updated_at,
  };
}

export const EDU_BLOG_LIST_CACHE_TAG = "edu-blog-list";

const SELECT_COLS_LITE =
  "id, title, slug, excerpt, edu_intent, edu_category_id, next_slug, related_slugs, product_ids, published_at, updated_at";
const SELECT_COLS_LITE_LEGACY =
  "id, title, slug, excerpt, edu_intent, next_slug, related_slugs, product_ids, published_at, updated_at";

async function loadPublishedEduBlogPostSummaries(): Promise<EduBlogPost[]> {
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const run = async (cols: string) => {
    const result = await supabase
      .from("posts")
      .select(cols)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .eq("is_private", false)
      .not("slug", "is", null)
      .order("published_at", { ascending: false });
    return { data: result.data as unknown[] | null, error: result.error };
  };

  let { data, error } = await run(SELECT_COLS_LITE);
  if (error && isMissingEduCategoryColumn(error.message)) {
    ({ data, error } = await run(SELECT_COLS_LITE_LEGACY));
  }
  if (error) {
    console.error("[edu-blog] listPublishedEduBlogPosts:", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) =>
      normalizePost({
        ...(row as Parameters<typeof normalizePost>[0]),
        body: null,
      }),
    )
    .filter((p): p is EduBlogPost => p != null);
}

/** 공개 목록 — 발행·비공개 제외 edu_blog만. 본문은 가져오지 않는다. 예약 발행(미래 published_at)은 시각이 지나야 노출된다. */
export function listPublishedEduBlogPosts(): Promise<EduBlogPost[]> {
  return unstable_cache(loadPublishedEduBlogPostSummaries, ["edu-blog-list"], {
    revalidate: 3600,
    tags: [EDU_BLOG_LIST_CACHE_TAG],
  })();
}

/** 제품 상세 카드용 — body 제외, 해당 product_id만, 짧게 캐시 */
export type EduBlogPostLite = Omit<EduBlogPost, "body"> & { body: null };

async function loadPublishedEduBlogPostsForProduct(
  productId: string,
  limit: number,
): Promise<EduBlogPostLite[]> {
  const id = productId.trim();
  if (!id) return [];
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const capped = Math.min(Math.max(limit, 1), 12);

  const run = async (cols: string) => {
    const result = await supabase
      .from("posts")
      .select(cols)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .contains("product_ids", [id])
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .eq("is_private", false)
      .not("slug", "is", null)
      .order("published_at", { ascending: false })
      .limit(capped);
    return { data: result.data as unknown[] | null, error: result.error };
  };

  let { data, error } = await run(SELECT_COLS_LITE);
  if (error && isMissingEduCategoryColumn(error.message)) {
    ({ data, error } = await run(SELECT_COLS_LITE_LEGACY));
  }
  if (error) {
    console.error("[edu-blog] listPublishedEduBlogPostsForProduct:", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) =>
      normalizePost({
        ...(row as Parameters<typeof normalizePost>[0]),
        body: null,
      }),
    )
    .filter((p): p is EduBlogPost => p != null)
    .map((p) => ({ ...p, body: null as null }));
}

export function listPublishedEduBlogPostsForProduct(
  productId: string,
  limit = 4,
): Promise<EduBlogPostLite[]> {
  const id = productId.trim();
  const capped = Math.min(Math.max(limit, 1), 12);
  return unstable_cache(
    () => loadPublishedEduBlogPostsForProduct(id, capped),
    ["edu-blog-for-product", id, String(capped)],
    { revalidate: 3600, tags: [`edu-blog-product:${id}`] },
  )();
}

/** 공개 칸(카테고리)별 목록 — 본문 제외 */
export async function listPublishedEduBlogPostsByCategory(
  categoryId: string,
  opts?: { limit?: number },
): Promise<EduBlogPost[]> {
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const limit = Math.min(Math.max(opts?.limit ?? 50, 1), 200);
  const { data, error } = await supabase
    .from("posts")
    .select(SELECT_COLS_LITE)
    .eq("source_type", EDU_BLOG_SOURCE_TYPE)
    .eq("edu_category_id", categoryId)
    .not("published_at", "is", null)
    .lte("published_at", nowIso)
    .eq("is_private", false)
    .not("slug", "is", null)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingEduCategoryColumn(error.message)) {
      // 칸 컬럼 미적용 — 카테고리 필터 불가
      return [];
    }
    console.error("[edu-blog] listPublishedEduBlogPostsByCategory:", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) =>
      normalizePost({
        ...(row as Parameters<typeof normalizePost>[0]),
        body: null,
      }),
    )
    .filter((p): p is EduBlogPost => p != null);
}

export async function getPublishedEduBlogBySlug(
  slug: string
): Promise<EduBlogPost | null> {
  const decoded = decodeURIComponent(slug);
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await selectEduPosts(async (cols) => {
    const result = await supabase
      .from("posts")
      .select(cols)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .eq("slug", decoded)
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .eq("is_private", false)
      .maybeSingle();
    return {
      data: result.data ? [result.data as unknown] : null,
      error: result.error,
    };
  });

  if (error) {
    console.error("[edu-blog] getPublishedEduBlogBySlug:", error.message);
    return null;
  }
  const row = data?.[0];
  if (!row) return null;
  return normalizePost(row as Parameters<typeof normalizePost>[0]);
}

/** slug 목록으로 발행 글 조회 (다음·관련용) */
export async function getPublishedEduBlogsBySlugs(
  slugs: string[]
): Promise<EduBlogPost[]> {
  const unique = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))];
  if (!unique.length) return [];

  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await selectEduPosts(async (cols) => {
    const result = await supabase
      .from("posts")
      .select(cols)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .in("slug", unique)
      .not("published_at", "is", null)
      .lte("published_at", nowIso)
      .eq("is_private", false);
    return { data: result.data as unknown[] | null, error: result.error };
  });

  if (error) {
    console.error("[edu-blog] getPublishedEduBlogsBySlugs:", error.message);
    return [];
  }

  const bySlug = new Map<string, EduBlogPost>();
  for (const row of data ?? []) {
    const post = normalizePost(row as Parameters<typeof normalizePost>[0]);
    if (post) bySlug.set(post.slug, post);
  }
  return unique.map((s) => bySlug.get(s)).filter((p): p is EduBlogPost => p != null);
}

/** Admin 목록 — 초안 포함 */
export async function listAdminEduBlogPosts(): Promise<
  (Omit<EduBlogPost, "published_at" | "slug"> & {
    slug: string | null;
    published_at: string | null;
    is_private: boolean;
  })[]
> {
  const supabase = createClient();
  const { data, error } = await selectEduPosts(async (cols) => {
    const result = await supabase
      .from("posts")
      .select(`${cols}, is_private`)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .order("updated_at", { ascending: false });
    return { data: result.data as unknown[] | null, error: result.error };
  });

  if (error) {
    console.error("[edu-blog] listAdminEduBlogPosts:", error.message);
    return [];
  }

  return (data ?? []).map((row) => {
    const r = row as {
      id: string;
      title: string;
      slug: string | null;
      body: string | null;
      excerpt: string | null;
      edu_intent: string | null;
      edu_category_id?: string | null;
      next_slug: string | null;
      related_slugs: string[] | null;
      product_ids: string[] | null;
      published_at: string | null;
      updated_at: string;
      is_private: boolean;
    };
    return {
      id: r.id,
      title: r.title,
      slug: r.slug,
      body: r.body,
      excerpt: r.excerpt,
      edu_intent: r.edu_intent,
      edu_category_id: r.edu_category_id ?? null,
      next_slug: r.next_slug,
      related_slugs: r.related_slugs ?? [],
      product_ids: r.product_ids ?? [],
      published_at: r.published_at,
      updated_at: r.updated_at,
      is_private: r.is_private ?? false,
    };
  });
}

export async function getAdminEduBlogById(id: string) {
  const supabase = createClient();
  const { data, error } = await selectEduPosts(async (cols) => {
    const result = await supabase
      .from("posts")
      .select(`${cols}, is_private, created_at`)
      .eq("id", id)
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .maybeSingle();
    return {
      data: result.data ? [result.data as unknown] : null,
      error: result.error,
    };
  });

  const row = data?.[0] as
    | {
        id: string;
        title: string;
        slug: string | null;
        body: string | null;
        excerpt: string | null;
        edu_intent: string | null;
        edu_category_id?: string | null;
        next_slug: string | null;
        related_slugs: string[] | null;
        product_ids: string[] | null;
        published_at: string | null;
        updated_at: string;
        created_at: string;
        is_private: boolean;
      }
    | undefined;

  if (error || !row) return null;
  return {
    ...row,
    edu_category_id: row.edu_category_id ?? null,
  };
}
