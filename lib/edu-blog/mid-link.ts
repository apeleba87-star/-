/** E1 실험: 본문 앞쪽 3분의 1 지점에 넣는 링크 하나. */

export type MidLink = { href: string; label: string; title: string };

/** 본문 30% 지점에 가장 가까운 소제목 위치. 피할 위치(avoid)와 겹치면 다음 후보. */
export function findMidLinkOffset(body: string, avoid?: number): number | null {
  const heads = [...body.matchAll(/^##\s+/gm)].map((m) => m.index ?? 0).filter((at) => at > 0 && at !== avoid);
  if (heads.length < 2) return null;
  const target = body.length * 0.3;
  return heads.reduce((best, at) => (Math.abs(at - target) < Math.abs(best - target) ? at : best));
}

const STOP = new Set(["청소", "방법", "사용", "사용법", "제거", "하는", "총정리", "정리", "하기", "있는", "이렇게"]);

function grams(title: string): Set<string> {
  const out = new Set<string>();
  for (const w of title.toLowerCase().split(/[^0-9a-z가-힣]+/)) {
    for (let i = 0; i + 1 < w.length; i++) {
      const g = w.slice(i, i + 2);
      if (!STOP.has(g)) out.add(g);
    }
  }
  return out;
}

/** 제목이 가장 많이 겹치는 글. 충분히 겹치는 글이 없으면 null. */
export function pickRelated<T extends { title: string }>(title: string, candidates: T[]): T | null {
  const base = grams(title);
  let best: T | null = null;
  let score = 1;
  for (const c of candidates) {
    let s = 0;
    for (const g of grams(c.title)) if (base.has(g)) s++;
    if (s > score) {
      score = s;
      best = c;
    }
  }
  return best;
}
