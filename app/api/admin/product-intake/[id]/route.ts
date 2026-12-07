import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createServerSupabase } from "@/lib/supabase-server";
import { PRODUCT_CATALOG_CACHE_TAG } from "@/lib/knowledge-hub/product-catalog";
import { PRODUCT_SALES_CACHE_TAG } from "@/lib/knowledge-hub/product-sales";
import {
  approveProductIntake,
  rejectProductIntake,
  type IntakePublishStatus,
} from "@/lib/knowledge-hub/product-intake/store";

type RouteCtx = { params: Promise<{ id: string }> };

async function requireEditor() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 }) };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin" && profile?.role !== "editor") {
    return { error: NextResponse.json({ ok: false, error: "권한이 없습니다." }, { status: 403 }) };
  }
  return { user };
}

/**
 * 제품 인입 대기 항목 처리.
 * body: { action: "approve", status: "draft" | "active", note? } | { action: "reject", note? }
 * 승인 = 공개 제품 DB에 추가 (draft 도 /products/{id} 로 접근 가능하므로 사실상 공개).
 */
export async function POST(req: Request, ctx: RouteCtx) {
  const auth = await requireEditor();
  if ("error" in auth && auth.error) return auth.error;
  const user = auth.user!;
  const { id } = await ctx.params;

  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    status?: string;
    note?: string;
  };

  if (body.action === "reject") {
    const result = await rejectProductIntake(id, user.id, body.note);
    if (!result.ok) return NextResponse.json(result, { status: result.status });
    revalidatePath("/admin/product-intake");
    return NextResponse.json({ ok: true, id });
  }

  if (body.action === "approve") {
    const result = await approveProductIntake(
      id,
      body.status as IntakePublishStatus,
      user.id,
      body.note
    );
    if (!result.ok) return NextResponse.json(result, { status: result.status });

    revalidateTag(PRODUCT_CATALOG_CACHE_TAG, { expire: 0 });
    revalidateTag(PRODUCT_SALES_CACHE_TAG, { expire: 0 });
    revalidatePath(`/products/${result.id}`);
    revalidatePath("/products");
    revalidatePath("/admin/knowledge-hub");
    revalidatePath("/admin/solutions");
    revalidatePath("/admin/product-intake");
    revalidatePath("/cleaning");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ ok: true, id: result.id, status: result.status });
  }

  return NextResponse.json({ ok: false, error: "지원하지 않는 작업입니다." }, { status: 400 });
}
