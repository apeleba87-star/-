/**
 * 카탈로그 밖 제휴 상품 자리. 링크는 cleaning_product_sales에 같은 ID로 저장한다.
 * 링크가 등록된 자리만 화면에 나온다.
 */

export const SUPPLY_SLOTS = {
  "supply-squeegee": "유리 스퀴지",
  "supply-microfiber": "극세사 걸레",
  "supply-gloves": "고무장갑",
  "supply-goggles": "보안경",
  "supply-spray": "분무기",
  "supply-brush": "청소솔",
  "supply-gap-brush": "틈새 청소솔",
  "supply-toilet-brush": "변기솔",
  "supply-scraper": "스크래퍼",
  "supply-scouring-pad": "수세미",
  "supply-mop": "밀대걸레",
  "supply-dehumidifier": "제습제",
  "supply-citric-acid": "구연산",
  "supply-baking-soda": "베이킹소다",
  "supply-percarbonate": "과탄산소다",
} as const;

export type SupplySlotId = keyof typeof SUPPLY_SLOTS;

export function equipmentSlotId(equipmentId: string): string {
  return `equipment-${equipmentId}`;
}

export function isExtraSalesSlot(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(SUPPLY_SLOTS, id) || /^equipment-[a-z0-9_-]+$/i.test(id);
}

/** 본문에 많이 나온 준비물 순. 링크 있는 것만 최대 3개. */
const SUPPLY_PATTERNS: Record<SupplySlotId, RegExp> = {
  "supply-squeegee": /스퀴지/g,
  "supply-microfiber": /극세사|마른 천/g,
  "supply-gloves": /고무장갑|장갑/g,
  "supply-goggles": /보안경|보호안경|고글/g,
  "supply-spray": /분무기/g,
  "supply-brush": /청소솔|솔로|솔질|브러시/g,
  "supply-gap-brush": /틈새 ?솔|칫솔|줄눈 ?솔/g,
  "supply-toilet-brush": /변기 ?솔|변기 ?브러시/g,
  "supply-scraper": /스크래퍼|헤라/g,
  "supply-scouring-pad": /수세미|스펀지/g,
  "supply-mop": /밀대|대걸레|마포/g,
  "supply-dehumidifier": /제습제/g,
  "supply-citric-acid": /구연산/g,
  "supply-baking-soda": /베이[킹킨]\s?소다/g,
  "supply-percarbonate": /과탄산/g,
};

/** 약품은 주의사항에서만 언급되는 경우가 많아 제목에 있을 때만 고른다. */
const TITLE_ONLY = new Set<SupplySlotId>(["supply-citric-acid", "supply-baking-soda", "supply-percarbonate"]);

/** 안전 경고·업체·소독 주제에는 준비물을 붙이지 않는다. */
const NO_SUPPLY_TITLE = /섞으면|응급실|염소가스|업체|비용|소독|방역|감염병/;

/** 특정 주제에서 어울리지 않는 준비물 */
const BLOCKED: Partial<Record<SupplySlotId, RegExp>> = {
  "supply-scouring-pad": /대리석|부식|손상|플라스틱|선풍기|매직블럭|락스/,
  "supply-brush": /마우스|키보드|대리석|부식|손상/,
  "supply-squeegee": /요석|변기|계단/,
  "supply-spray": /락스/,
};

export function pickSupplySlots(
  title: string,
  body: string,
  available: (id: SupplySlotId) => boolean,
  limit = 3,
): { id: SupplySlotId; name: string }[] {
  if (NO_SUPPLY_TITLE.test(title)) return [];
  // 주의사항·금지 문장에만 나온 도구는 제외
  const usable = body
    .replace(/^##\s+.*(주의|하면 안|금지)[\s\S]*?(?=^##\s|(?![\s\S]))/gm, "")
    .split(/(?<=[.!?\n])/)
    .filter((s) => !/않|금지|피하|마세요|말고|안 됩니다/.test(s))
    .join("");
  return (Object.keys(SUPPLY_SLOTS) as SupplySlotId[])
    .filter(available)
    .filter((id) => !BLOCKED[id]?.test(title))
    .filter((id) => !TITLE_ONLY.has(id) || (title.match(SUPPLY_PATTERNS[id])?.length ?? 0) > 0)
    .map((id) => ({ id, name: SUPPLY_SLOTS[id], n: (usable.match(SUPPLY_PATTERNS[id])?.length ?? 0) + (TITLE_ONLY.has(id) ? 100 : 0) }))
    .filter((s) => s.n >= 1)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit)
    .map(({ id, name }) => ({ id, name }));
}
