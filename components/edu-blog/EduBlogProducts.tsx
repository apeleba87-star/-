"use client";

import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import AffiliateDisclosure from "@/components/affiliate/AffiliateDisclosure";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";
import {
  hasCoupangPartnersSales,
  isCoupangPartnersUrl,
} from "@/lib/affiliate/coupang-disclosure";
import { productBuyTrackPath } from "@/lib/knowledge-hub/product-buy-path";
import { ensureVisitorCookies } from "@/lib/analytics/visitor-ids";
import { trackProductBuyClick } from "@/lib/analytics/gtag";

type Props = {
  products: KnowledgeProduct[];
};

/** 카드 가독성: 첫 문장만, 40자 넘으면 잘라서 한 줄 안에 담는다 */
function shortenSummary(summary: string): string {
  const firstSentence = summary.split(/(?<=[.。!?！？])\s/)[0] ?? summary;
  const base = firstSentence.trim();
  return base.length > 40 ? `${base.slice(0, 40)}…` : base;
}

export default function EduBlogProducts({ products }: Props) {
  if (!products.length) return null;

  const showAffiliate = hasCoupangPartnersSales(products);

  return (
    <section data-track="blog_products" className="mt-12 space-y-3" aria-labelledby="edu-blog-products-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="edu-blog-products-heading"
            className="text-[15px] font-extrabold tracking-tight text-[#191f28]"
          >
            맞는 제품
          </h2>
          <p className="mt-1 text-[13px] text-[#8b95a1]">이 주제에 쓸 수 있는 기존 카탈로그 제품입니다.</p>
        </div>
        {showAffiliate ? <AffiliateDisclosure variant="compact" /> : null}
      </div>
      <ul className="overflow-hidden rounded-2xl bg-[#f9fafb] ring-1 ring-[#e5e8eb]">
        {products.map((p, i) => {
          const buyHref = p.salesUrl ? productBuyTrackPath(p.id, "blog_product") : null;
          const buyLabel = p.salesLabel?.trim() || "구매하기";
          const affiliate = isCoupangPartnersUrl(p.salesUrl);
          return (
            <li
              key={p.id}
              className={i < products.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
            >
              <div className="flex items-stretch gap-0">
                <Link
                  href={`/products/${p.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 transition hover:bg-white active:bg-[#f2f4f6]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e8f3ff] text-[11px] font-bold text-[#3182f6]">
                    {(p.brand || "품").slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-[#8b95a1]">{p.brand}</span>
                    <span className="mt-0.5 block truncate text-[15px] font-bold text-[#191f28]">
                      {p.name}
                    </span>
                    {p.summary ? (
                      <span className="mt-0.5 block text-[13px] text-[#8b95a1] line-clamp-1">
                        {shortenSummary(p.summary)}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
                </Link>
                {buyHref ? (
                  <a
                    href={buyHref}
                    rel={affiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
                    onClick={() => {
                      ensureVisitorCookies();
                      trackProductBuyClick({
                        productId: p.id,
                        source: "blog_product",
                        label: buyLabel,
                      });
                    }}
                    className="flex w-[4.5rem] shrink-0 flex-col items-center justify-center gap-0.5 border-l border-[#e5e8eb] bg-[#3182f6] px-2 text-[12px] font-bold text-white hover:bg-[#1b64da]"
                    aria-label={`${p.name} 구매하기`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    구매
                  </a>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
