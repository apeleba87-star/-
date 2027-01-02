import { NextRequest, NextResponse } from "next/server";
import { isBotUserAgent } from "@/lib/affiliate/click-filter";
import {
  logProductSalesClick,
  resolveProductSalesDestination,
} from "@/lib/knowledge-hub/product-sales-clicks";

type RouteCtx = { params: Promise<{ id: string }> };

const NO_INDEX = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };

function redirect(url: string | URL) {
  return NextResponse.redirect(url, { status: 302, headers: NO_INDEX });
}

export async function GET(req: NextRequest, ctx: RouteCtx) {
  // 봇은 제휴 링크로 보내지 않고 집계에서도 뺀다
  if (isBotUserAgent(req.headers.get("user-agent"))) {
    return new NextResponse("Forbidden", { status: 403, headers: NO_INDEX });
  }

  const { id: rawId } = await ctx.params;
  let productId = "";
  try {
    productId = decodeURIComponent(rawId || "").trim();
  } catch {
    productId = "";
  }
  const from = req.nextUrl.searchParams.get("from");

  if (!productId) return redirect(new URL("/products", req.url));

  const destination = await resolveProductSalesDestination(productId);
  await logProductSalesClick({
    productId,
    destinationUrl: destination,
    source: from ?? "go_buy",
    req,
  });

  if (destination) return redirect(destination);

  // 판매 링크 없으면 제품 상세로
  return redirect(new URL(`/products/${encodeURIComponent(productId)}`, req.url));
}
