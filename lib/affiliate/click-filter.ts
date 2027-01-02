/** 구매 클릭에서 봇·자동 요청을 가려낸다. */
const BOT_UA =
  /bot|crawl|spider|slurp|compatible;|meta-webindexer|meta-external|facebookexternalhit|externalagent|headless|lighthouse|curl\/|wget|python|axios|node-fetch|undici|go-http|java\/|okhttp|scrapy|httpclient|yeti|daumoa|preview|inspectiontool|chatgpt-user|perplexity/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  const value = ua?.trim();
  if (!value || value === "node" || !value.startsWith("Mozilla/")) return true;
  return BOT_UA.test(value);
}

/** 클릭 직전 브라우저가 남기는 출처 쿠키 (noreferrer 링크 대응) */
export const BUY_SOURCE_PAGE_COOKIE = "buy_src_page";
export const BUY_SOURCE_COOKIE = "buy_src";

export function sanitizeSourcePage(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  const path = value.split(/[?#]/)[0] ?? "";
  try {
    return decodeURIComponent(path).slice(0, 512);
  } catch {
    return path.slice(0, 512);
  }
}

export function sanitizeSource(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  return value && /^[a-z0-9_-]{1,64}$/i.test(value) ? value : null;
}
