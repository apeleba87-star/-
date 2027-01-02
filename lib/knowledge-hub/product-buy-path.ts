/**
 * 클라이언트·서버 공용 — supabase/server-only 의존 없음.
 * `/go/buy` 추적 URL과 구매 링크 해석만 담당.
 */

export type ProductPurchaseLink = {
  url: string;
  label: string;
  /** 제품 전용 링크면 true, 스토어 홈이면 false */
  isProductLink: boolean;
};

export function normalizeSalesLabel(label: string | null | undefined): string {
  return (label ?? "").trim().replace(/구메/g, "구매");
}

/** 클릭 추적용 공개 경로 (서버에서 로그 후 스토어로 리다이렉트) */
export function productBuyTrackPath(productId: string, source?: string | null): string {
  const base = `/go/buy/${encodeURIComponent(productId)}`;
  if (!source?.trim()) return base;
  return `${base}?from=${encodeURIComponent(source.trim().slice(0, 64))}`;
}

/**
 * 제품 전용 구매 링크만 반환.
 * url은 클릭 추적용 `/go/buy/{id}` 경로 (실제 스토어는 리다이렉트).
 * 링크 없으면 null — UI는 「상품 준비중입니다」로 안내.
 */
export function resolveProductPurchase(
  product: {
    id: string;
    name: string;
    salesUrl?: string | null;
    salesLabel?: string | null;
  },
  opts?: { source?: string },
): ProductPurchaseLink | null {
  const productUrl = product.salesUrl?.trim();
  if (productUrl && /^https?:\/\//i.test(productUrl)) {
    const source = opts?.source ?? "product_detail";
    return {
      url: productBuyTrackPath(product.id, source),
      label: normalizeSalesLabel(product.salesLabel) || `${product.name} 구매하기`,
      isProductLink: true,
    };
  }
  return null;
}
