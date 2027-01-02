/** 비교 페이지 제품 사진. 제조사 사진은 scripts/fetch-compare-images.ts로 받는다. */
type ImageRule = { maker?: string; keyword: string; match: string[]; exclude?: string[] };

const YUHAN = "유한클로락스";
const LG = "LG생활건강";

export const COMPARE_IMAGES: Record<string, ImageRule> = {
  "pungklin-drain-cleaner": { maker: YUHAN, keyword: "펑크린 배수관 세정제 1L", match: ["펑크린"], exclude: ["겔", "울트라"] },
  "pungklin-ultra-gel": { maker: YUHAN, keyword: "펑크린 울트라겔 500ml", match: ["펑크린", "울트라겔"] },
  "yuhanrox-mold-remover": { maker: YUHAN, keyword: "유한락스 곰팡이제거제 500ml", match: ["유한락스", "곰팡이제거제"], exclude: ["젤", "겔"] },
  "yuhanrox-multiaction-washer": { maker: YUHAN, keyword: "유한락스 세탁조세정제 500ml", match: ["유한락스", "세탁조"] },
  "homestar-magic-pungpung": { maker: LG, keyword: "홈스타 매직펑펑 2L", match: ["매직펑펑"], exclude: ["겔"] },
  "homestar-mold-ssak-gel": { maker: LG, keyword: "홈스타 바르는 곰팡이 싹", match: ["홈스타", "바르는곰팡이싹"] },
  "homestar-mold-ssak-spray": { maker: LG, keyword: "홈스타 뿌리는 곰팡이 싹 750ml", match: ["홈스타", "뿌리는곰팡이싹"], exclude: ["맥스"] },
  "homestar-rox-3x-foam": { maker: LG, keyword: "홈스타 락스와세제 3X 폼스프레이", match: ["홈스타", "3x"] },
  "homestar-perfect-washer": { maker: LG, keyword: "홈스타 퍼펙트 세탁조 클리너", match: ["홈스타", "세탁조클리너"], exclude: ["버블"] },
  "3m-pic10": { keyword: "3M PIC10 스티커 크리너", match: ["pic10"] },
  "okong-sticker-remover": { keyword: "오공 스티커제거제 250ml", match: ["오공", "스티커제거제"], exclude: ["펜"] },
};

export const makerImage = (id: string) => (COMPARE_IMAGES[id]?.maker ? `/compare/${id}.webp` : null);

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_!]/g, "");

export function pickCoupangMatch<T extends { productName: string; productImage: string }>(id: string, list: T[]): T | null {
  const rule = COMPARE_IMAGES[id];
  if (!rule) return null;
  return (
    list.find((p) => {
      const name = norm(p.productName);
      return p.productImage.startsWith("https://") && rule.match.every((m) => name.includes(m)) && !rule.exclude?.some((x) => name.includes(x));
    }) ?? null
  );
}
