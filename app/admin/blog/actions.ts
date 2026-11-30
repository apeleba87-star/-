"use server";

import { createServerSupabase } from "@/lib/supabase-server";
import {
  saveEduBlogPostCore,
  type EduBlogSaveInput,
  type EduBlogSaveResult,
} from "@/lib/edu-blog/save-post";

export type { EduBlogSaveInput, EduBlogSaveResult };

async function requireEditor() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, error: "로그인이 필요합니다. 다시 로그인해 주세요." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin" && profile?.role !== "editor") {
    return { ok: false as const, error: "저장 권한이 없습니다. (admin/editor만 가능)" };
  }
  return { ok: true as const, supabase, userId: user.id };
}

export async function saveEduBlogPost(input: EduBlogSaveInput): Promise<EduBlogSaveResult> {
  const auth = await requireEditor();
  if (!auth.ok) return auth;

  const result = await saveEduBlogPostCore(auth.supabase, input, { createdBy: auth.userId });
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, id: result.id, created: result.created, slug: result.slug, published_at: result.published_at };
}
