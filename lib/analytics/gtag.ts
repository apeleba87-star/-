/**
 * GA4 커스텀 이벤트 (브라우저). Measurement ID는 layout에 이미 설정됨.
 */

import { rememberBuySource } from "@/lib/analytics/visitor-ids";

type GtagFn = (...args: unknown[]) => void;

function gtag(): GtagFn | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { gtag?: GtagFn };
  return typeof w.gtag === "function" ? w.gtag : null;
}

export function trackGaEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): void {
  const fn = gtag();
  if (!fn) return;
  const clean: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === "") continue;
      clean[k] = v;
    }
  }
  try {
    fn("event", eventName, clean);
  } catch {
    // ignore
  }
}

/** 제품 구매 CTA → `/go/buy` 직전 */
export function trackProductBuyClick(input: {
  productId: string;
  source?: string | null;
  label?: string | null;
}): void {
  rememberBuySource(input.source);
  trackGaEvent("product_buy_click", {
    product_id: input.productId,
    source: input.source ?? "unknown",
    item_name: input.label ?? undefined,
  });
}
