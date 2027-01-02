/** 비교 페이지용 용량·비용 계산. 서버 의존 없음. */

export const PRICE_MAX_AGE_DAYS = 30;

/** "500ml", "1L", "500ml×4", "500ml x 4개" → 총 ml. 해석할 수 없으면 null. */
export function parseTotalVolumeMl(label: string | null | undefined): number | null {
  const text = (label ?? "").replace(/\s+/g, "").toLowerCase();
  const m = text.match(/^(\d+(?:\.\d+)?)(ml|l)(?:[×x*](\d+)(?:개|입|병)?)?$/);
  if (!m) return null;
  const each = Number(m[1]) * (m[2] === "l" ? 1000 : 1);
  const total = Math.round(each * (m[3] ? Number(m[3]) : 1));
  return total > 0 ? total : null;
}

export type PriceInput = {
  product_id: string;
  pack_label: string;
  volume_ml: number | null;
  price_krw: number;
  seller: string;
  priced_at: string;
  comparable: boolean;
};

export type ComparePrice = { packLabel: string; volumeMl: number; priceKrw: number; seller: string; pricedAt: string };

/** 비교 가능하고 최근인 가격 중 가장 최근 것, 같은 날이면 ml당 싼 것. */
export function pickComparePrice(rows: PriceInput[], productId: string, now = new Date()): ComparePrice | null {
  const limit = now.getTime() - PRICE_MAX_AGE_DAYS * 86_400_000;
  const list: ComparePrice[] = [];
  for (const r of rows) {
    if (r.product_id !== productId || !r.comparable) continue;
    const t = Date.parse(`${r.priced_at}T00:00:00+09:00`);
    if (!Number.isFinite(t) || t < limit) continue;
    const volumeMl = r.volume_ml ?? parseTotalVolumeMl(r.pack_label);
    if (!volumeMl) continue;
    list.push({ packLabel: r.pack_label, volumeMl, priceKrw: r.price_krw, seller: r.seller, pricedAt: r.priced_at });
  }
  list.sort((a, b) => b.pricedAt.localeCompare(a.pricedAt) || a.priceKrw / a.volumeMl - b.priceKrw / b.volumeMl);
  return list[0] ?? null;
}

export function costForMl(price: ComparePrice, ml: number): number {
  return Math.round((price.priceKrw / price.volumeMl) * ml);
}

/** 원액 1 : 물 waterParts 로 희석한 용액 1L 비용 */
export function costPerDilutedLiter(price: ComparePrice, waterParts: number): number {
  return costForMl(price, 1000 / (1 + waterParts));
}

export function formatKrw(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}
