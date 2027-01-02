"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import AffiliateDisclosure from "@/components/affiliate/AffiliateDisclosure";
import { useAffiliateVariant } from "@/components/affiliate/useAffiliateVariant";
import { experimentSource } from "@/lib/affiliate/experiments";
import { ensureVisitorCookies } from "@/lib/analytics/visitor-ids";
import { trackProductBuyClick } from "@/lib/analytics/gtag";

type Props =
  | {
      href: string;
      label: string;
      productId: string;
      source?: string;
      preparing?: false;
      affiliate?: boolean;
    }
  | {
      preparing: true;
      productId: string;
      href?: never;
      label?: never;
      source?: never;
      affiliate?: never;
    };

function productIdFromBuyHref(href: string): string | null {
  try {
    const path = href.startsWith("http")
      ? new URL(href).pathname
      : href.split("?")[0] ?? href;
    const m = path.match(/\/go\/buy\/([^/]+)/);
    return m ? decodeURIComponent(m[1]!) : null;
  } catch {
    return null;
  }
}

function sourceFromBuyHref(href: string): string | null {
  try {
    const q = href.includes("?") ? href.slice(href.indexOf("?")) : "";
    return new URLSearchParams(q).get("from");
  } catch {
    return null;
  }
}

/** 제품 상세 하단 구매 CTA — 아래로 스크롤 시 잠시 숨겨 본문 가림 완화 */
export default function ProductPurchaseBar(props: Props) {
  const [hidden, setHidden] = useState(false);
  const preparing = props.preparing === true;
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    setMobile(window.matchMedia("(max-width: 767px)").matches);
  }, []);
  const variant = useAffiliateVariant("mobile_bar", mobile && !preparing);
  const alwaysVisible = variant === "fixed";

  useEffect(() => {
    if (alwaysVisible) {
      setHidden(false);
      return;
    }
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const goingDown = y > lastY + 4;
        const goingUp = y < lastY - 4;
        if (goingDown && y > 96) setHidden(true);
        else if (goingUp || y < 48) setHidden(false);
        lastY = y;
        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [alwaysVisible]);

  const onBuyClick = () => {
    if (preparing) return;
    ensureVisitorCookies();
    const id = props.productId || productIdFromBuyHref(props.href) || "";
    trackProductBuyClick({
      productId: id,
      source: variant
        ? experimentSource("mobile_bar", variant)
        : (props.source ?? sourceFromBuyHref(props.href)),
      label: props.label,
    });
  };

  return (
    <div
      data-bar-variant={variant ?? undefined}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 transition-transform duration-200 ${
        hidden ? "translate-y-[110%]" : "translate-y-0"
      }`}
    >
      <div className="pointer-events-auto w-full max-w-lg">
        {preparing ? (
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(25,31,40,0.08)] ring-1 ring-[#e5e8eb]">
            <p
              role="status"
              className="flex min-h-[44px] w-full items-center justify-center bg-[#f2f4f6] px-5 text-[14px] font-bold text-[#4e5968]"
            >
              상품 준비중입니다
            </p>
            <Link
              href={`/contact?topic=supply&product=${encodeURIComponent(props.productId)}`}
              className="flex min-h-[44px] items-center justify-center border-t border-[#e5e8eb] text-[13px] font-bold text-[#3182f6] hover:bg-[#f9fafb]"
            >
              입점·대량 문의
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(25,31,40,0.08)] ring-1 ring-[#e5e8eb]">
            {props.affiliate ? (
              <div className="border-b border-[#e5e8eb] px-3 py-2">
                <AffiliateDisclosure variant="inline" />
              </div>
            ) : null}
            <a
              href={props.href}
              rel={props.affiliate ? "noopener noreferrer sponsored" : "noopener noreferrer"}
              onClick={onBuyClick}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#3182f6] px-5 text-base font-bold text-white hover:bg-[#1b64da]"
            >
              {props.label}
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
