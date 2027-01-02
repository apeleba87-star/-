"use client";

import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { trackProductBuyClick } from "@/lib/analytics/gtag";
import { ensureVisitorCookies } from "@/lib/analytics/visitor-ids";
import { productBuyTrackPath } from "@/lib/knowledge-hub/product-buy-path";

type Props = {
  id: string;
  source: string;
  label?: string;
  className?: string;
  children?: ReactNode;
};

export default function AffiliateBuyLink({
  id,
  source,
  label = "구매하기",
  className,
  children,
}: Props) {
  return (
    <a
      href={productBuyTrackPath(id, source)}
      rel="noopener noreferrer sponsored nofollow"
      onClick={(e) => {
        e.stopPropagation();
        try {
          ensureVisitorCookies();
        } catch {
          // storage 차단
        }
        trackProductBuyClick({ productId: id, source, label });
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={
        className ??
        "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#3182f6] px-4 text-[14px] font-bold text-white no-underline hover:bg-[#1b64da]"
      }
    >
      {children ?? (
        <>
          {label}
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
        </>
      )}
    </a>
  );
}
