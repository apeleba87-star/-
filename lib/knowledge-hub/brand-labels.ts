/**
 * 제품 브랜드·이름 화면 표기 (한글 우선).
 * 저장값은 그대로 두고, UI에서만 변환한다.
 */

const BRAND_KO: Record<string, string> = {
  Kiehl: "키엘",
  kiehl: "키엘",
  Betco: "벳코",
  betco: "벳코",
  Diversey: "다이버시",
  diversey: "다이버시",
  Ecolab: "이콜랩",
  ecolab: "이콜랩",
  TANA: "타나",
  Tana: "타나",
  tana: "타나",
  Zep: "젭",
  zep: "젭",
  "3M": "쓰리엠",
  Numatic: "뉴매틱",
  Nilfisk: "닐피스크",
  Kärcher: "커처",
  Karcher: "커처",
  IPC: "아이피씨",
};

export function brandLabelKo(brand: string): string {
  const raw = brand.trim();
  if (!raw) return raw;
  if (BRAND_KO[raw]) return BRAND_KO[raw]!;
  const lower = raw.toLowerCase();
  for (const [k, v] of Object.entries(BRAND_KO)) {
    if (k.toLowerCase() === lower) return v;
  }
  // 이미 한글·숫자만이면 그대로
  if (!/[A-Za-z]/.test(raw)) return raw;
  return BRAND_KO[raw] ?? raw;
}

/** 목록·칩용: 영문 괄호 표기를 걷어내고 한글만 남긴다. */
export function productNameLabelKo(name: string): string {
  const t = name.trim();
  if (!t) return t;

  // Tablefit (테이블피트) → 테이블피트
  const engThenKo = t.match(
    /^[A-Za-z][A-Za-z0-9\s\-'.]*\s*[（(]\s*([^)）]*[\uac00-\ud7a3][^)）]*)\s*[)）]\s*$/,
  );
  if (engThenKo?.[1]) return engThenKo[1].trim();

  // 사니칼 (Sanikal) / 엑손 포르테(Xon Forte) → 한글만
  const stripped = t
    .replace(/\s*[（(][^)）]*[A-Za-z][^)）]*[)）]\s*$/u, "")
    .trim();
  return stripped || t;
}
