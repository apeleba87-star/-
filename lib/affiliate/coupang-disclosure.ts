/** 쿠팡 파트너스 대가성 고지 — 공정위·파트너스 가이드 권장 문구 */

export const COUPANG_PARTNERS_DISCLOSURE =
  "이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

export const COUPANG_PARTNERS_SHORT_LABEL = "쿠팡 파트너스";

/** 파트너스 딥링크·광고 도메인 판별 (일반 coupang.com 복사 URL은 제외) */
export function isCoupangPartnersUrl(url: string | null | undefined): boolean {
  const raw = url?.trim();
  if (!raw) return false;
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    if (host === "link.coupang.com" || host.endsWith(".link.coupang.com")) return true;
    if (host === "coupa.ng" || host.endsWith(".coupa.ng")) return true;
    if (host === "ads-partners.coupang.com") return true;
    // 파트너스 트래킹 파라미터가 붙은 쿠팡 URL
    if (host === "www.coupang.com" || host === "coupang.com" || host.endsWith(".coupang.com")) {
      return (
        u.searchParams.has("subId") ||
        u.searchParams.has("traceId") ||
        u.searchParams.has("lptag")
      );
    }
    return false;
  } catch {
    return /link\.coupang\.com|coupa\.ng|ads-partners\.coupang\.com/i.test(raw);
  }
}

export function hasCoupangPartnersSales(
  items: Array<{ salesUrl?: string | null }>,
): boolean {
  return items.some((p) => isCoupangPartnersUrl(p.salesUrl));
}
