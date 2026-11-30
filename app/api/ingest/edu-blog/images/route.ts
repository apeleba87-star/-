import { NextRequest, NextResponse } from "next/server";
import { verifyEduBlogIngestSecret } from "@/lib/edu-blog/ingest-auth";
import { createServiceSupabase } from "@/lib/supabase-server";
import { uploadKnowledgeMedia } from "@/lib/knowledge-hub/media/upload-knowledge-media";
import type { KnowledgeMediaRole } from "@/lib/knowledge-hub/media/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 외부 프로그램 → 청소지식 이미지 업로드.
 * Auth: Authorization: Bearer EDU_BLOG_INGEST_SECRET 또는 x-ingest-secret
 * Form: file, entity_id(slug 권장), role?=inline, alt?
 */
export async function POST(req: NextRequest) {
  if (!verifyEduBlogIngestSecret(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "업로드 본문을 읽지 못했습니다." }, { status: 413 });
  }

  const entityId = String(form.get("entity_id") ?? form.get("slug") ?? "").trim();
  const role = (String(form.get("role") ?? "inline").trim() || "inline") as KnowledgeMediaRole;
  const alt = String(form.get("alt") ?? "").trim() || null;
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "이미지 파일을 선택해 주세요." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createServiceSupabase();
  } catch {
    return NextResponse.json({ ok: false, error: "server_misconfigured" }, { status: 500 });
  }

  const result = await uploadKnowledgeMedia(supabase, {
    entityType: "edu_blog",
    entityId,
    role,
    alt,
    file,
    mimeType: file.type || undefined,
    createdBy: null,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    url: result.url,
    thumb_url: result.thumb_url,
    media: result.media,
    meta_saved: result.meta_saved,
    markdown: `![${alt || "이미지"}](${result.url} "edu-align:center")`,
  });
}
