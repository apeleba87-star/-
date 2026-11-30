import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { verifyCronSecret } from "@/lib/cron-auth";
import { PRODUCT_SALES_CACHE_TAG } from "@/lib/knowledge-hub/product-sales";

export const dynamic = "force-dynamic";

/** 판매 링크 캐시 즉시 무효화 (DB 대량 삭제 후 등) */
export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}

async function handle(req: NextRequest) {
  if (!verifyCronSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  revalidateTag(PRODUCT_SALES_CACHE_TAG, { expire: 0 });
  revalidatePath("/products");
  revalidatePath("/admin/knowledge-hub");
  revalidatePath("/cleaning");
  return NextResponse.json({ ok: true, revalidated: PRODUCT_SALES_CACHE_TAG });
}
