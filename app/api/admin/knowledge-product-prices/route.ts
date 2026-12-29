import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { listMergedProducts } from "@/lib/knowledge-hub/product-catalog";
import {
  loadCurrentProductPriceSnapshots,
  parseProductPriceCsv,
  previewProductPriceRows,
  saveProductPriceSnapshots,
  type ProductPriceInput,
} from "@/lib/knowledge-hub/product-prices";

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

export async function GET() {
  const auth = await requireEditor();
  if ("error" in auth && auth.error) return auth.error;
  const loaded = await loadCurrentProductPriceSnapshots();
  if (!loaded.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: loaded.missingTable
          ? "마이그레이션 224_cleaning_product_price_snapshots.sql 을 먼저 적용해야 합니다."
          : loaded.error,
      },
      { status: loaded.missingTable ? 503 : 500 }
    );
  }
  return NextResponse.json({ ok: true, rows: loaded.rows });
}

export async function POST(req: Request) {
  const auth = await requireEditor();
  if ("error" in auth && auth.error) return auth.error;

  const body = (await req.json()) as { csv?: string; items?: ProductPriceInput[] };
  let items = Array.isArray(body.items) ? body.items : [];
  if (typeof body.csv === "string") {
    const parsed = parseProductPriceCsv(body.csv);
    if (!parsed.ok) return NextResponse.json(parsed, { status: 400 });
    items = parsed.rows;
  }
  if (!items.length) {
    return NextResponse.json({ ok: false, error: "미리 볼 항목이 없습니다." }, { status: 400 });
  }
  if (items.length > 500) {
    return NextResponse.json({ ok: false, error: "한 번에 최대 500건까지 확인할 수 있습니다." }, { status: 400 });
  }

  const products = await listMergedProducts();
  const preview = previewProductPriceRows(items, new Set(products.map((p) => p.id)));
  if (!preview.ok) return NextResponse.json(preview, { status: 400 });
  return NextResponse.json({ ok: true, rows: preview.rows });
}

export async function PUT(req: Request) {
  const auth = await requireEditor();
  if ("error" in auth && auth.error) return auth.error;
  if (!("user" in auth) || !auth.user) {
    return NextResponse.json({ ok: false, error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body = (await req.json()) as { items?: ProductPriceInput[] };
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) {
    return NextResponse.json({ ok: false, error: "저장할 항목이 없습니다." }, { status: 400 });
  }
  if (items.length > 500) {
    return NextResponse.json({ ok: false, error: "한 번에 최대 500건까지 저장할 수 있습니다." }, { status: 400 });
  }

  const products = await listMergedProducts();
  const preview = previewProductPriceRows(items, new Set(products.map((p) => p.id)));
  if (!preview.ok) return NextResponse.json(preview, { status: 400 });

  const result = await saveProductPriceSnapshots(preview.rows, auth.user.id);
  if (!result.ok) return NextResponse.json(result, { status: 400 });
  return NextResponse.json(result);
}
