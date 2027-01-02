/** 화면 개선 실험. 결과는 PostHog의 exp_<key> 속성으로 나눠 본다. 근거와 기준은 docs/growth/log.md */

export type GrowthExperiment = {
  title: string;
  /** 첫 번째가 대조군 */
  variants: readonly [string, string];
  /** 이 시각(KST)부터 배정한다. 그 전에는 ?exp=key:variant 미리보기만 된다. */
  startAt: string;
};

export const GROWTH_EXPERIMENTS = {
  // E1: 블로그 본문 중간 링크
  blog_mid_link: { title: "블로그 본문 중간 링크", variants: ["off", "on"], startAt: "2027-01-02T00:00:00+09:00" },
  // E2: 가이드 첫 화면에 세제와 방법 먼저
  guide_quick: { title: "가이드 첫 화면 요약", variants: ["base", "quick"], startAt: "2027-01-02T00:00:00+09:00" },
} as const satisfies Record<string, GrowthExperiment>;

export type GrowthExperimentKey = keyof typeof GROWTH_EXPERIMENTS;

export function pickGrowthVariant(key: GrowthExperimentKey, visitorId: string): string {
  let h = 2166136261;
  const input = `${key}:${visitorId}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  return GROWTH_EXPERIMENTS[key].variants[(h >>> 0) % 2]!;
}
