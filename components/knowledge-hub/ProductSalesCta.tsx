"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import AffiliateDisclosure from "@/components/affiliate/AffiliateDisclosure";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";
import { isCoupangPartnersUrl } from "@/lib/affiliate/coupang-disclosure";
import { productBuyTrackPath } from "@/lib/knowledge-hub/product-buy-path";
import { ensureVisitorCookies } from "@/lib/analytics/visitor-ids";
import { trackProductBuyClick } from "@/lib/analytics/gtag";

type Props = {
  product: KnowledgeProduct;
  className?: string;
  /** 클릭 출처 (집계용). 기본 recipe */
  source?: string;
};

/** 판매 URL이 있을 때만 구매 버튼. 없으면 준비중 안내. 클릭은 /go/buy 경유 추적. */
export default function ProductSalesCta({ product, className, source = "recipe" }: Props) {
  if (!product.salesUrl) {
    return (
      <div className={`flex flex-col gap-2 ${className ?? ""}`}>
        <p
          role="status"
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#f2f4f6] px-5 py-3 text-sm font-bold text-[#4e5968]"
        >
          상품 준비중입니다
        </p>
        <Link
          href={`/contact?topic=supply&product=${encodeURIComponent(product.id)}`}
          className="text-center text-[13px] font-bold text-[#3182f6] hover:underline"
        >
          입점·대량 문의
        </Link>
      </div>
    );
  }

  const href = productBuyTrackPath(product.id, source);
  const label = product.salesLabel ?? `${product.name} 구매하기`;
  const affiliate = isCoupangPartnersUrl(product.salesUrl);

  return (
    <div className={`flex flex-col gap-2 ${className ?? ""}`}>
      {affiliate ? <AffiliateDisclosure variant="compact" /> : null}
      <a
        href={href}
        rel={affiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
        onClick={() => {
          ensureVisitorCookies();
          trackProductBuyClick({ productId: product.id, source, label });
        }}
        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#3182f6] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b64da]"
      >
        {label}
        <ExternalLink className="h-4 w-4" aria-hidden />
      </a>
    </div>
  );
}
