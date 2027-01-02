/**
 * 제휴 실험 정의 (클라이언트·서버 공용).
 * 클릭 source 형식: `{실험}_{그룹}`. 노출은 GA4 `affiliate_exposure`로 남긴다.
 */

export type AffiliateExperiment = {
  key: string;
  title: string;
  variants: { id: string; label: string }[];
};

export const AFFILIATE_EXPERIMENTS = {
  blog_place: {
    key: "blog_place",
    title: "블로그 추천 위치",
    variants: [
      { id: "top", label: "글 상단" },
      { id: "mid", label: "본문 중간" },
    ],
  },
  blog_label: {
    key: "blog_label",
    title: "블로그 버튼 문구",
    variants: [
      { id: "buy", label: "구매하기" },
      { id: "price", label: "쿠팡에서 가격 보기" },
    ],
  },
  mobile_bar: {
    key: "mobile_bar",
    title: "모바일 하단 구매 바",
    variants: [
      { id: "hide", label: "스크롤 시 숨김" },
      { id: "fixed", label: "항상 표시" },
    ],
  },
} as const satisfies Record<string, AffiliateExperiment>;

export type AffiliateExperimentKey = keyof typeof AFFILIATE_EXPERIMENTS;

export function experimentSource(key: AffiliateExperimentKey, variant: string): string {
  return `${key}_${variant}`;
}

/** 블로그 추천 카드는 두 실험을 한 클릭에 함께 기록: blog_pick_{위치}_{문구} */
export function blogPickSource(place: string, label: string): string {
  return `blog_pick_${place}_${label}`;
}

export function sourceMatchesVariant(
  source: string,
  key: AffiliateExperimentKey,
  variant: string,
): boolean {
  if (source === experimentSource(key, variant)) return true;
  const m = source.match(/^blog_pick_([a-z]+)_([a-z]+)$/);
  if (!m) return false;
  if (key === "blog_place") return m[1] === variant;
  if (key === "blog_label") return m[2] === variant;
  return false;
}

/** 방문자마다 고정된 그룹. 실험별로 독립 배정. */
export function pickVariant(key: AffiliateExperimentKey, visitorId: string): string {
  let h = 2166136261;
  const input = `${key}:${visitorId}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const { variants } = AFFILIATE_EXPERIMENTS[key];
  return variants[(h >>> 0) % variants.length]!.id;
}

/** 같은 별점끼리만 구매 가능한 제품을 앞으로. 별점 순서는 유지. */
export function preferPurchasableWithinTies<T>(
  items: T[],
  rank: (item: T) => number,
  purchasable: (item: T) => boolean,
): T[] {
  const out: T[] = [];
  let i = 0;
  while (i < items.length) {
    let j = i + 1;
    while (j < items.length && rank(items[j]!) === rank(items[i]!)) j++;
    const group = items.slice(i, j);
    out.push(...group.filter(purchasable), ...group.filter((g) => !purchasable(g)));
    i = j;
  }
  return out;
}
