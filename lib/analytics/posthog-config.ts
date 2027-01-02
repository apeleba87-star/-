/** PostHog 설정과 수집 범위. 서버·브라우저 공용. */

export const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() ?? "";
export const POSTHOG_HOST = (process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com").replace(/\/+$/, "");
export const POSTHOG_ENABLED = POSTHOG_KEY.length > 0;
export const POSTHOG_REGION = POSTHOG_HOST.includes("eu.") ? "유럽연합(독일)" : "미국";

/** 공개 콘텐츠 화면만 수집한다. 여기에 없는 화면(로그인, 마이페이지, 관리자, 문의, 구인 등)은 제외. */
const ALLOWED_ROOTS = new Set([
  "about", "archive", "blog", "cases", "categories", "cleaning", "compare", "demand",
  "equipment", "estimate", "guides", "industry-news", "job-market-report", "marketing-report",
  "materials", "move", "news", "places", "pollution", "practice", "privacy", "products",
  "search", "services", "solutions", "tender-awards", "tenders", "terms", "지역",
]);

const BLOCKED_PREFIXES = ["/tenders/dashboard"];

const ALLOWED_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "page", "sort", "category", "tab",
]);

export function isTrackablePath(pathname: string): boolean {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (path === "/" || path === "") return true;
  if (BLOCKED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return false;
  return ALLOWED_ROOTS.has(path.split("/")[1] ?? "");
}

/** 주소에서 해시와 허용되지 않은 쿼리를 지운다. 제외 화면은 최상위 경로만 남긴다. */
export function sanitizeAnalyticsUrl(raw: string): string {
  if (!/^https?:\/\//i.test(raw)) return raw;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "";
  }
  const own = typeof window !== "undefined" ? url.host === window.location.host : url.host.endsWith("cleanidex.co.kr");
  if (!own) return `${url.origin}/`;
  if (!isTrackablePath(url.pathname)) return `${url.origin}/${url.pathname.split("/")[1] ?? ""}`;
  const kept = new URLSearchParams();
  url.searchParams.forEach((v, k) => {
    if (ALLOWED_PARAMS.has(k)) kept.append(k, v.slice(0, 100));
  });
  const q = kept.toString();
  return `${url.origin}${url.pathname}${q ? `?${q}` : ""}`;
}

export function sanitizeAnalyticsProps(props: Record<string, unknown>): Record<string, unknown> {
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === "string") {
      if (/^https?:\/\//i.test(v)) props[k] = sanitizeAnalyticsUrl(v);
      else if (k.endsWith("pathname") && v.startsWith("/") && !isTrackablePath(v)) props[k] = `/${v.split("/")[1] ?? ""}`;
      else if (k === "$elements_chain") props[k] = v.replace(/((?:attr__)?href=")([^"]*)"/g, (_m, pre: string, href: string) => `${pre}${sanitizeHref(href)}"`);
    } else if (k === "$heatmap_data" && v && typeof v === "object") {
      const out: Record<string, unknown[]> = {};
      for (const [u, points] of Object.entries(v as Record<string, unknown[]>)) {
        let path = "";
        try {
          path = new URL(u).pathname;
        } catch {
          continue;
        }
        if (!isTrackablePath(path)) continue;
        const clean = sanitizeAnalyticsUrl(u);
        out[clean] = [...(out[clean] ?? []), ...points];
      }
      props[k] = out;
    } else if ((k === "$set" || k === "$set_once") && v && typeof v === "object") {
      sanitizeAnalyticsProps(v as Record<string, unknown>);
    }
  }
  return props;
}

function sanitizeHref(href: string): string {
  if (/^(tel|mailto|sms):/i.test(href)) return href.split(":")[0] + ":";
  if (/^https?:\/\//i.test(href)) return sanitizeAnalyticsUrl(href);
  const path = href.split(/[?#]/)[0] ?? "";
  return path.startsWith("/") && !isTrackablePath(path) ? `/${path.split("/")[1] ?? ""}` : path;
}
