/** 중복 판정용 최소 제품 정보 */
export type CatalogLite = {
  id: string;
  brand: string;
  name: string;
  aliases: string[];
};

export type DuplicateMatch = {
  id: string;
  brand: string;
  name: string;
  /** 같은 브랜드에서 이름이 겹침 → 거부 대상 */
  level: "hard" | "soft";
  matched: string;
};

/** 공백·기호·대소문자를 없앤 비교 키 (한글·영문·숫자만 남김) */
export function normalizeKey(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * 이름에서 비교 키 집합을 만든다.
 * 「스틱스 (Stix)」 → { 스틱스스틱스, 스틱스, stix } 처럼 전체·괄호 밖·괄호 안을 모두 넣는다.
 */
export function nameKeys(name: string): Set<string> {
  const keys = new Set<string>();
  const add = (v: string) => {
    const k = normalizeKey(v);
    if (k.length >= 2) keys.add(k);
  };
  add(name);
  add(name.replace(/[(（[][^)）\]]*[)）\]]/g, " "));
  for (const m of name.matchAll(/[(（[]([^)）\]]*)[)）\]]/g)) add(m[1] ?? "");
  return keys;
}

function keysOfMany(values: string[]): Set<string> {
  const out = new Set<string>();
  for (const v of values) for (const k of nameKeys(v)) out.add(k);
  return out;
}

/**
 * 후보 제품이 기존 제품과 겹치는지 찾는다.
 * - 후보 이름 키 ↔ 기존 이름·별칭 키
 * - 후보 별칭 키 ↔ 기존 이름 키 (별칭끼리는 흔한 말이 많아 비교하지 않음)
 * 같은 브랜드면 hard(등록 거부), 다른 브랜드면 soft(알림만).
 */
export function findDuplicates(
  candidate: { id: string; brand: string; name: string; aliases: string[] },
  existing: CatalogLite[]
): DuplicateMatch[] {
  const candidateNameKeys = nameKeys(candidate.name);
  const candidateAliasKeys = keysOfMany(candidate.aliases);
  const candidateBrand = normalizeKey(candidate.brand);

  const matches: DuplicateMatch[] = [];
  for (const e of existing) {
    if (e.id === candidate.id) continue;
    const existingNameKeys = nameKeys(e.name);
    const existingAliasKeys = keysOfMany(e.aliases);

    let matched: string | null = null;
    for (const k of candidateNameKeys) {
      if (existingNameKeys.has(k) || existingAliasKeys.has(k)) {
        matched = k;
        break;
      }
    }
    if (!matched) {
      for (const k of candidateAliasKeys) {
        if (existingNameKeys.has(k)) {
          matched = k;
          break;
        }
      }
    }
    if (!matched) continue;

    const sameBrand = candidateBrand !== "" && candidateBrand === normalizeKey(e.brand);
    matches.push({
      id: e.id,
      brand: e.brand,
      name: e.name,
      level: sameBrand ? "hard" : "soft",
      matched,
    });
  }
  return matches;
}
