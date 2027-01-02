import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";
import { isCoupangPartnersUrl } from "@/lib/affiliate/coupang-disclosure";

/** 구매 가능한 제품 중에서 주제에 맞는 것만 고른다. 앞쪽 규칙이 우선. */
const PICK_RULES: { match: RegExp; exclude?: RegExp; ids: string[]; caution?: string }[] = [
  { match: /피비원|pb-?1/i, ids: ["pb-1"], caution: "강알칼리성이니 장갑을 끼고 희석 비율을 지켜 주세요." },
  { match: /대리석/, exclude: /손상|부식/, ids: ["kns-all-clean-pro-s"] },
  {
    match: /담배\s?냄새|지린내|하수구 냄새|배수구 냄새/,
    ids: ["ultrachem-ultra-de-odor", "betco-push"],
  },
  { match: /니코틴|담배/, exclude: /벽지|도배/, ids: ["landmark-gp-1-orange", "kns-touch-clean-gold-a"] },
  { match: /오븐|탄 냄비/, ids: ["malpyo-higi-oven-cleaner"], caution: "강알칼리성이니 장갑과 보안경을 착용하고 환기해 주세요." },
  {
    match: /기름때|후드|알칼리성 세제/,
    exclude: /워싱소다|빨래/,
    ids: ["pb-1", "tana-grease-perfect", "kiehl-graset"],
    caution: "장갑을 끼고 알루미늄·도장면에는 쓰기 전에 라벨을 확인해 주세요.",
  },
  {
    match: /베이[킹킨]\s?소다/,
    ids: ["pb-1", "ecolab-oasis-137"],
    caution: "장갑을 끼고 알루미늄·도장면에는 쓰기 전에 라벨을 확인해 주세요.",
  },
  {
    match: /구연산/,
    ids: ["toiler-new-prime-accent", "ecoc-hwacheong", "taeyoung-s-clean"],
    caution: "산성 세정제는 락스와 섞으면 위험하고, 대리석 같은 천연석에는 쓰지 마세요.",
  },
  {
    match: /요석|변기|노란때/,
    exclude: /배관 막힘/,
    ids: ["taeyoung-s-clean", "betco-stix", "toiler-new-prime-accent"],
    caution: "산성 세정제는 락스와 섞으면 위험합니다. 락스를 쓴 직후에는 이어서 쓰지 마세요.",
  },
  {
    match: /스테인리스/,
    ids: ["kidchem-midas", "comerce-sb-clean"],
  },
  {
    match: /녹물/,
    ids: ["betco-best-bet", "taeyoung-s-clean"],
    caution: "산성 세정제는 락스와 섞으면 위험합니다.",
  },
  {
    match: /구연산|물때|석회|욕조|다이소 제거제/,
    ids: ["toiler-new-prime-accent", "hygiene-neopro-rc", "ecoc-hwacheong"],
    caution: "산성 세정제는 락스와 섞으면 위험하고, 대리석 같은 천연석에는 쓰지 마세요.",
  },
  {
    match: /곰팡이/,
    exclude: /벽지|습도|온도|계절|누수/,
    ids: ["gyeyang-mold-zero-gold"],
    caution: "산성 세정제와 절대 섞지 말고 환기한 상태에서 사용하세요.",
  },
  { match: /스티커|접착/, ids: ["kns-speed-remover-n"], caution: "용제형이니 환기하고 눈에 띄지 않는 곳에 먼저 시험해 주세요." },
  { match: /창문|유리창|창틀/, exclude: /곰팡이/, ids: ["zep-quick-easy-q1-glass", "kiehl-glassqueen"], caution: "코팅 유리나 필름을 붙인 창에는 쓰기 전에 라벨을 확인해 주세요." },
  { match: /계단/, ids: ["zep-quick-easy-q41-floor", "malpyo-forex-fc"] },
  {
    match: /바닥|분진/,
    exclude: /콩자갈|변색/,
    ids: ["zep-quick-easy-q41-floor", "diversey-accumix"],
  },
];

const EXCLUDED = /세탁기|업체|비용|소독|방역|감염병|섞으면|염소가스|뜨거운물|대리석 손상|부식|열화|외벽|에어컨|마우스|키보드|선풍기/;

export type BlogPick = {
  id: string;
  name: string;
  brand: string;
  summary: string;
  heading: string;
  caution: string | null;
  coupang: boolean;
};

function firstSentence(text: string | null | undefined): string {
  const t = (text ?? "").trim();
  const s = t.split(/(?<=[.!?])\s/)[0] ?? t;
  return s.length > 110 ? `${s.slice(0, 110)}…` : s;
}

/** 주제에 맞고 지금 살 수 있는 제품. products에는 salesUrl이 채워져 있어야 한다. */
export function findBlogPickCandidates(
  title: string,
  products: KnowledgeProduct[],
  preferredIds: string[] = [],
): { candidates: KnowledgeProduct[]; caution: string | null } {
  if (EXCLUDED.test(title)) return { candidates: [], caution: null };
  const rule = PICK_RULES.find((r) => r.match.test(title) && !r.exclude?.test(title));
  if (!rule) return { candidates: [], caution: null };
  const byId = new Map(products.map((p) => [p.id, p]));
  const ids = [...preferredIds.filter((id) => rule.ids.includes(id)), ...rule.ids];
  const candidates = [...new Set(ids)]
    .map((id) => byId.get(id))
    .filter((p): p is KnowledgeProduct => !!p && p.status !== "draft" && !!p.salesUrl);
  return { candidates, caution: rule.caution ?? null };
}

export function buildBlogPick(
  title: string,
  products: KnowledgeProduct[],
  preferredIds: string[] = [],
): BlogPick | null {
  const { candidates, caution } = findBlogPickCandidates(title, products, preferredIds);
  const p = candidates[0];
  if (!p) return null;
  const aboutProduct = /피비원|pb-?1|오븐크리너|추천/i.test(title);
  return {
    id: p.id,
    name: p.name,
    brand: p.brand ?? "",
    summary: firstSentence(p.summary),
    heading: aboutProduct
      ? "이 글에서 다룬 제품"
      : /냄새|지린내/.test(title)
        ? "그래도 냄새가 남을 때"
        : /왜 |결로|계단|바닥 청소|분진|대리석/.test(title)
          ? "이 작업에 맞는 전용 세제"
          : "그래도 안 지워질 때",
    caution,
    coupang: isCoupangPartnersUrl(p.salesUrl),
  };
}

/** 본문 중간 삽입 위치: 사용 순서 다음 섹션, 없으면 가운데 ## 앞. */
export function splitBodyForPick(body: string): [string, string] | null {
  const heads = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => ({ at: m.index ?? 0, text: m[1] ?? "" }));
  if (heads.length < 2) return null;
  let stepIdx = heads.findIndex((h) => /안 (지워|빠)|그래도/.test(h.text));
  if (stepIdx < 0) stepIdx = heads.findIndex((h) => /순서/.test(h.text));
  if (stepIdx < 0) stepIdx = heads.findIndex((h) => /방법|단계/.test(h.text));
  const target =
    (stepIdx >= 0 ? heads[stepIdx + 1] : undefined) ?? heads[Math.floor(heads.length / 2)]!;
  if (target.at === 0) return null;
  return [body.slice(0, target.at), body.slice(target.at)];
}
