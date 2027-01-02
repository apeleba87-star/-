import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";

export type BlogContinueLink = {
  href: string;
  label: string;
  hint: string;
};

const TOPIC_RULES: {
  titleNeedles: string[];
  productIds: string[];
  links: BlogContinueLink[];
}[] = [
  {
    titleNeedles: ["구연산", "요석", "석회", "물때"],
    productIds: ["kiehl-powerfix-gel", "kiehl-santex", "kiehl-kallinex"],
    links: [
      { href: "/pollution/limescale", label: "요석·석회", hint: "원인과 제거 흐름" },
      { href: "/solutions/home/restroom/tile/lime-deposit", label: "화장실 타일 석회", hint: "부위별 사용법" },
      { href: "/solutions/home/windows/window/lime-deposit", label: "유리창 석회", hint: "부위별 사용법" },
    ],
  },
  {
    titleNeedles: ["피비원", "PB-1", "PB1", "pb-1"],
    productIds: ["pb-1"],
    links: [{ href: "/products/pb-1", label: "피비원 사용법", hint: "희석·주의·재질" }],
  },
  {
    titleNeedles: ["니코틴", "담배"],
    productIds: ["kiehl-tornado", "kiehl-powerfix-gel"],
    links: [
      { href: "/pollution/nicotine", label: "니코틴 오염", hint: "원인과 제거 흐름" },
      { href: "/solutions/home/restroom/ceiling/nicotine", label: "화장실 천장 니코틴", hint: "부위별 사용법" },
    ],
  },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "");
}

function productNeedles(product: KnowledgeProduct): string[] {
  const raw = [product.name, product.id, ...(product.aliases ?? [])];
  const extra: string[] = [];
  for (const item of raw) {
    const stripped = item.replace(/\s*[((（][^)）]*[)）]\s*/g, " ").trim();
    if (stripped) extra.push(stripped);
  }
  return [...new Set([...raw, ...extra])]
    .map((item) => item.trim())
    .filter((item) => normalize(item).length >= 3);
}

export function matchProductsInText(products: KnowledgeProduct[], text: string): KnowledgeProduct[] {
  const haystack = normalize(text);
  if (!haystack) return [];
  const scored = products
    .filter((product) => product.status !== "draft")
    .map((product) => {
      const hit = productNeedles(product)
        .filter((needle) => haystack.includes(normalize(needle)))
        .sort((a, b) => b.length - a.length)[0];
      return hit ? { product, score: hit.length } : null;
    })
    .filter((row): row is { product: KnowledgeProduct; score: number } => row != null)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, "ko"));
  return scored.map((row) => row.product);
}

function topicRuleForTitle(title: string) {
  return TOPIC_RULES.find((rule) => rule.titleNeedles.some((needle) => title.includes(needle))) ?? null;
}

export function resolveBlogContinue(opts: {
  title: string;
  body: string | null;
  storedIds: string[];
  products: KnowledgeProduct[];
  /** 주제에 맞는 구매 가능 제품. 제목에 나온 제품 다음에 먼저 넣는다. */
  purchasable?: KnowledgeProduct[];
}): { products: KnowledgeProduct[]; links: BlogContinueLink[] } {
  const byId = new Map(opts.products.map((product) => [product.id, product]));
  const titleMatches = matchProductsInText(opts.products, opts.title);
  const stored = opts.storedIds
    .map((id) => byId.get(id))
    .filter((product): product is KnowledgeProduct => product != null && product.status !== "draft");
  const topic = topicRuleForTitle(opts.title);
  const topicProducts = (topic?.productIds ?? [])
    .map((id) => byId.get(id))
    .filter((product): product is KnowledgeProduct => product != null && product.status !== "draft");

  const ordered: KnowledgeProduct[] = [];
  const seen = new Set<string>();
  const buyable = (p: KnowledgeProduct) => !!p.salesUrl;
  const storedRanked = [...stored.filter(buyable), ...stored.filter((p) => !buyable(p))];
  const extra = (opts.purchasable ?? []).slice(0, stored.some(buyable) ? 0 : 2);
  for (const product of [...titleMatches, ...extra, ...storedRanked, ...topicProducts]) {
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    ordered.push(product);
    if (ordered.length >= 3) break;
  }

  return {
    products: ordered,
    links: topic?.links ?? [],
  };
}
