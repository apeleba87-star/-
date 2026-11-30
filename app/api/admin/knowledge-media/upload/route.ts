import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import type { KnowledgeMediaEntityType, KnowledgeMediaRole } from "@/lib/knowledge-hub/media/constants";
import { uploadKnowledgeMedia } from "@/lib/knowledge-hub/media/upload-knowledge-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "editor") {
    return NextResponse.json({ ok: false, error: "권한이 없습니다." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "업로드 본문을 읽지 못했습니다." }, { status: 413 });
  }

  const entityType = String(form.get("entity_type") ?? "").trim() as KnowledgeMediaEntityType;
  const entityId = String(form.get("entity_id") ?? "").trim();
  const role = (String(form.get("role") ?? "cover").trim() || "cover") as KnowledgeMediaRole;
  const alt = String(form.get("alt") ?? "").trim() || null;
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "이미지 파일을 선택해 주세요." }, { status: 400 });
  }

  const result = await uploadKnowledgeMedia(supabase, {
    entityType,
    entityId,
    role,
    alt,
    file,
    createdBy: user.id,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    ok: true,
    media: result.media,
    url: result.url,
    thumb_url: result.thumb_url,
    meta_saved: result.meta_saved,
  });
}
