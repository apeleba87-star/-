import { NextRequest, NextResponse } from "next/server";
import { verifyEduBlogIngestSecret } from "@/lib/edu-blog/ingest-auth";
import { EDU_BLOG_INTENTS, eduBlogPath } from "@/lib/edu-blog/constants";
import { saveEduBlogPostCore } from "@/lib/edu-blog/save-post";
import { createServiceSupabase } from "@/lib/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const INTENT_VALUES = new Set(EDU_BLOG_INTENTS.map((i) => i.value));

type IngestPostBody = {
  title?: unknown;
  slug?: unknown;
  body?: unknown;
  excerpt?: unknown;
  edu_intent?: unknown;
  edu_category_id?: unknown;
  next_slug?: unknown;
  related_slugs?: unknown;
  product_ids?: unknown;
  /** 기본 true — 즉시 발행. false면 초안 */
  publish?: unknown;
  /** UTC ISO 예약 발행 */
  publish_at?: unknown;
};

function asString(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t || null;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").map((s) => s.trim()).filter(Boolean);
}

/**
 * 외부 프로그램 → 청소지식 글 upsert(slug) + 발행.
 * Auth: Authorization: Bearer EDU_BLOG_INGEST_SECRET 또는 x-ingest-secret
 * Body JSON: title, slug, body?, excerpt?, edu_intent?, edu_category_id?,
 *   next_slug?, related_slugs?, product_ids?, publish?=true, publish_at?
 * 발행(publish true·기본) 시 product_ids 1개 이상 필수. 초안은 publish:false.
 */
export async function POST(req: NextRequest) {
  if (!verifyEduBlogIngestSecret(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let body: IngestPostBody;
  try {
    body = (await req.json()) as IngestPostBody;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json_body" }, { status: 400 });
  }

  const title = asString(body.title);
  const slug = asString(body.slug);
  if (!title) return NextResponse.json({ ok: false, error: "title_required" }, { status: 400 });
  if (!slug) return NextResponse.json({ ok: false, error: "slug_required" }, { status: 400 });

  const eduIntent = asString(body.edu_intent);
  if (eduIntent && !INTENT_VALUES.has(eduIntent as (typeof EDU_BLOG_INTENTS)[number]["value"])) {
    return NextResponse.json(
      { ok: false, error: "edu_intent_invalid", allowed: [...INTENT_VALUES] },
      { status: 400 }
    );
  }

  const publish = body.publish === undefined ? true : Boolean(body.publish);
  const publishAt = asString(body.publish_at);

  let supabase;
  try {
    supabase = createServiceSupabase();
  } catch {
    return NextResponse.json({ ok: false, error: "server_misconfigured" }, { status: 500 });
  }

  const result = await saveEduBlogPostCore(
    supabase,
    {
      title,
      slug,
      body: typeof body.body === "string" ? body.body : null,
      excerpt: asString(body.excerpt),
      edu_intent: eduIntent,
      edu_category_id: asString(body.edu_category_id),
      next_slug: asString(body.next_slug),
      related_slugs: asStringArray(body.related_slugs),
      product_ids: asStringArray(body.product_ids),
      publish,
      publishAt,
      upsertBySlug: true,
    },
    { createdBy: null }
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.status ?? 400 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.id,
      slug: result.slug,
      created: result.created,
      published_at: result.published_at,
      path: eduBlogPath(result.slug),
    },
    { status: result.created ? 201 : 200 }
  );
}
