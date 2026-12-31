/**
 * 같은 의도·같은 제품의 중복 글.
 * 패자 slug → 승자 slug. 원인 설명과 사용법은 의도가 달라 묶지 않는다.
 */
export const EDU_BLOG_CANONICAL_SLUG: Record<string, string> = {
  "베이킨-소다-사용방법": "베이킹소다 청소 활용법 총정리",
  "다이소-요석제거제-사용법성분부터-변기-요석석회-제거-방법까지":
    "다이소-요석-석회-제거제-사용법과-성분-총정리",
  "다이소-요석-제거제-사용방법변기-요석석회물때-제거하는-법":
    "다이소-요석-석회-제거제-사용법과-성분-총정리",
  "락스로-안-지워지는-변기-노란때다이소-요석제거제-사용법":
    "변기-노란때는-물때가-아닐-수-있습니다다이소-요석제거제-사용법",
  "주방후드-청소-방법-기름때-완벽-제거": "주방-부업-기름때-후드-제거-방법",
};

export function resolveEduBlogCanonicalSlug(slug: string): string {
  return EDU_BLOG_CANONICAL_SLUG[slug] ?? slug;
}

export function isEduBlogDuplicateSlug(slug: string): boolean {
  return Boolean(EDU_BLOG_CANONICAL_SLUG[slug]);
}
