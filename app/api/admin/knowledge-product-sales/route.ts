import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createServerSupabase } from "@/lib/supabase-server";
import {
  PRODUCT_SALES_CACHE_TAG,
  upsertProductSalesBulk,
  type ProductSalesBulkItem,
} from "@/lib/knowledge-hub/product-sales";
import { listMergedProducts } from "@/lib/knowledge-hub/product-catalog";

type Body = {
  items?: ProductSalesBulkItem[];
};

export async function PUT(req: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin" && profile?.role !== "editor") {
    return NextResponse.json({ ok: false, error: "권한이 없습니다." }, { status: 403 });
  }

  const body = (await req.json()) as Body;
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) {
    return NextResponse.json({ ok: false, error: "저장할 항목이 없습니다." }, { status: 400 });
  }
  if (items.length > 500) {
    return NextResponse.json({ ok: false, error: "한 번에 최대 500건까지 저장할 수 있습니다." }, { status: 400 });
  }

  const products = await listMergedProducts();
  const knownIds = new Set(products.map((p) => p.id));
  const unknown = items.filter((it) => !knownIds.has(it.productId?.trim() ?? ""));
  if (unknown.length) {
    return NextResponse.json(
      {
        ok: false,
        error: `알 수 없는 제품 ID: ${unknown
          .slice(0, 5)
          .map((u) => u.productId)
          .join(", ")}${unknown.length > 5 ? "…" : ""}`,
      },
      { status: 404 }
    );
  }

  const result = await upsertProductSalesBulk(items, user.id);
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }

  revalidateTag(PRODUCT_SALES_CACHE_TAG, { expire: 0 });
  revalidatePath("/products");
  revalidatePath("/admin/knowledge-hub");
  revalidatePath("/cleaning");
  for (const item of items) {
    revalidatePath(`/products/${item.productId}`);
  }

  return NextResponse.json({ ok: true, saved: result.saved });
}
