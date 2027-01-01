import { revalidatePath, revalidateTag } from "next/cache";
import { EDU_BLOG_LIST_CACHE_TAG } from "@/lib/edu-blog/queries";
import type { SupabaseClient } from "@supabase/supabase-js";
import { EDU_BLOG_SOURCE_TYPE } from "@/lib/edu-blog/constants";

export type EduBlogSaveInput = {
  id?: string;
  title: string;
  slug: string;
  body: string | null;
  excerpt: string | null;
  edu_intent: string | null;
  edu_category_id?: string | null;
  next_slug: string | null;
  related_slugs: string[];
  product_ids: string[];
  publish: boolean;
  /** 기존 발행 시각 유지용 */
  existingPublishedAt?: string | null;
  /** 예약 발행 시각(UTC ISO). 미래면 그 시각에 자동 공개, 비우면 즉시 발행 */
  publishAt?: string | null;
  /** true면 slug 기준 upsert (ingest). id가 있으면 id 우선 */
  upsertBySlug?: boolean;
};

export type EduBlogSaveResult =
  | { ok: true; id: string; created: boolean; slug: string; published_at: string | null }
  | { ok: false; error: string; status?: number };

function explainDbError(message: string): string {
  const m = message.toLowerCase();
  if (
    m.includes("edu_intent") ||
    m.includes("next_slug") ||
    m.includes("related_slugs") ||
    m.includes("product_ids") ||
    m.includes("edu_category_id")
  ) {
    return "DB에 청소지식 컬럼이 없습니다. supabase/migrations/198·202 을 적용한 뒤 다시 저장하세요.";
  }
  if (m.includes("duplicate") || m.includes("unique")) {
    return "같은 슬러그(또는 source)의 글이 이미 있습니다. 슬러그를 바꿔 주세요.";
  }
  if (m.includes("row-level security") || m.includes("rls")) {
    return "권한(RLS) 때문에 저장되지 않았습니다. admin/editor 계정으로 다시 로그인해 주세요.";
  }
  return message;
}

function resolvePublishedAt(input: EduBlogSaveInput): string | null {
  if (!input.publish) return null;
  const raw = input.publishAt?.trim();
  if (raw) {
    const t = new Date(raw);
    if (!Number.isNaN(t.getTime())) return t.toISOString();
  }
  const existing = input.existingPublishedAt?.trim() || null;
  if (existing) {
    const t = new Date(existing).getTime();
    if (!Number.isNaN(t) && t <= Date.now()) return existing;
  }
  return new Date().toISOString();
}

function buildPayload(input: EduBlogSaveInput, published_at: string | null) {
  const slug = input.slug.trim();
  const related = (input.related_slugs ?? []).filter(
    (s) => s && s !== slug && s !== (input.next_slug ?? "").trim()
  );
  return {
    title: input.title.trim(),
    slug,
    body: input.body,
    excerpt: input.excerpt,
    category_id: null as string | null,
    newsletter_include: false,
    source_type: EDU_BLOG_SOURCE_TYPE,
    source_ref: slug,
    edu_intent: input.edu_intent,
    edu_category_id: input.edu_category_id?.trim() || null,
    next_slug: input.next_slug?.trim() || null,
    related_slugs: related,
    product_ids: input.product_ids ?? [],
    published_at,
    is_private: false,
    updated_at: new Date().toISOString(),
  };
}

function revalidateEduBlog(slug: string) {
  revalidateTag(EDU_BLOG_LIST_CACHE_TAG, { expire: 0 });
  revalidatePath("/blog");
  revalidatePath("/admin/blog");
  revalidatePath(`/blog/${encodeURIComponent(slug)}`);
  revalidatePath("/sitemap.xml");
}

async function updateById(
  supabase: SupabaseClient,
  id: string,
  payload: Record<string, unknown>
): Promise<{ id: string } | { error: string }> {
  const withCategory = await supabase
    .from("posts")
    .update(payload)
    .eq("id", id)
    .eq("source_type", EDU_BLOG_SOURCE_TYPE)
    .select("id")
    .maybeSingle();

  if (!withCategory.error) {
    if (!withCategory.data?.id) {
      return {
        error:
          "저장되지 않았습니다. (권한 또는 글 ID 문제) 새로고침 후 다시 시도하거나, 마이그레이션 198 적용 여부를 확인하세요.",
      };
    }
    return { id: withCategory.data.id };
  }

  if (!String(withCategory.error.message).includes("edu_category_id")) {
    return { error: explainDbError(withCategory.error.message) };
  }

  const legacy = { ...payload };
  delete legacy.edu_category_id;
  const without = await supabase
    .from("posts")
    .update(legacy)
    .eq("id", id)
    .eq("source_type", EDU_BLOG_SOURCE_TYPE)
    .select("id")
    .maybeSingle();

  if (without.error) return { error: explainDbError(without.error.message) };
  if (!without.data?.id) {
    return {
      error:
        "저장되지 않았습니다. (권한 또는 글 ID 문제) 새로고침 후 다시 시도하거나, 마이그레이션 198 적용 여부를 확인하세요.",
    };
  }
  return { id: without.data.id };
}

async function insertPost(
  supabase: SupabaseClient,
  payload: Record<string, unknown>,
  createdBy: string | null | undefined
): Promise<{ id: string } | { error: string }> {
  const row: Record<string, unknown> = { ...payload, created_by: createdBy ?? null };
  const withCategory = await supabase.from("posts").insert(row).select("id").maybeSingle();

  if (!withCategory.error) {
    if (!withCategory.data?.id) {
      return {
        error:
          "저장되지 않았습니다. admin/editor로 로그인했는지, DB 마이그레이션 198이 적용됐는지 확인하세요.",
      };
    }
    return { id: withCategory.data.id };
  }

  if (!String(withCategory.error.message).includes("edu_category_id")) {
    return { error: explainDbError(withCategory.error.message) };
  }

  const legacy = { ...row };
  delete legacy.edu_category_id;
  const without = await supabase.from("posts").insert(legacy).select("id").maybeSingle();
  if (without.error) return { error: explainDbError(without.error.message) };
  if (!without.data?.id) {
    return {
      error:
        "저장되지 않았습니다. admin/editor로 로그인했는지, DB 마이그레이션 198이 적용됐는지 확인하세요.",
    };
  }
  return { id: without.data.id };
}

/**
 * 청소지식(edu_blog) 글 저장. admin server action · ingest API 공용.
 * upsertBySlug면 slug로 찾아 update, 없으면 insert.
 */
export async function saveEduBlogPostCore(
  supabase: SupabaseClient,
  input: EduBlogSaveInput,
  options?: { createdBy?: string | null }
): Promise<EduBlogSaveResult> {
  const slug = input.slug.trim();
  const title = input.title.trim();
  if (!title) return { ok: false, error: "제목을 입력해 주세요.", status: 400 };
  if (!slug) return { ok: false, error: "슬러그는 필수입니다.", status: 400 };

  const productIds = (input.product_ids ?? [])
    .map((id) => id.trim())
    .filter(Boolean);
  /** 발행(예약 포함) 시 제품 연결 필수 — 초안은 허용 */
  if (input.publish && productIds.length === 0) {
    return {
      ok: false,
      error:
        "발행하려면 제품(product_ids)을 1개 이상 연결해야 합니다. 초안으로 저장하려면 발행을 해제하세요.",
      status: 400,
    };
  }

  let existingId = input.id?.trim() || null;
  let existingPublishedAt = input.existingPublishedAt ?? null;

  if (!existingId && input.upsertBySlug) {
    const { data: existing } = await supabase
      .from("posts")
      .select("id, published_at")
      .eq("source_type", EDU_BLOG_SOURCE_TYPE)
      .eq("slug", slug)
      .maybeSingle();
    if (existing?.id) {
      existingId = existing.id;
      if (existingPublishedAt == null) {
        existingPublishedAt = (existing.published_at as string | null) ?? null;
      }
    }
  }

  const published_at = resolvePublishedAt({ ...input, existingPublishedAt });
  const payload = buildPayload({ ...input, product_ids: productIds }, published_at);

  if (existingId) {
    const updated = await updateById(supabase, existingId, payload);
    if ("error" in updated) return { ok: false, error: updated.error, status: 400 };
    revalidateEduBlog(slug);
    return { ok: true, id: updated.id, created: false, slug, published_at };
  }

  const inserted = await insertPost(supabase, payload, options?.createdBy);
  if ("error" in inserted) return { ok: false, error: inserted.error, status: 400 };
  revalidateEduBlog(slug);
  return { ok: true, id: inserted.id, created: true, slug, published_at };
}
