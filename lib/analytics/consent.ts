/** 이용 분석 수집 거부 설정. 브라우저별로 저장한다. */

export const ANALYTICS_OPT_OUT_KEY = "cx_analytics_opt_out";
export const GA_MEASUREMENT_ID = "G-JXV9GMLMEZ";

export function isAnalyticsOptedOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(ANALYTICS_OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

const TRACKING_KEY = /^(_ga|_gid|_gcl|_fwb|wcs|ph_|__ph|ad_session_id$|ad_visitor_id$)/;

function clearStorage(storage: Storage) {
  for (const key of Object.keys(storage)) {
    if (TRACKING_KEY.test(key)) storage.removeItem(key);
  }
}

export function clearAnalyticsStorage(): void {
  try {
    clearStorage(window.localStorage);
    clearStorage(window.sessionStorage);
  } catch {
    // storage 차단
  }
  const host = window.location.hostname;
  const parts = host.split(".");
  const domains = ["", `; domain=${host}`];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0]?.trim();
    if (!name || !TRACKING_KEY.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; path=/; max-age=0${d}`;
  }
}

/** 저장에 실패하면 false */
export function setAnalyticsOptOut(optOut: boolean): boolean {
  try {
    if (optOut) window.localStorage.setItem(ANALYTICS_OPT_OUT_KEY, "1");
    else window.localStorage.removeItem(ANALYTICS_OPT_OUT_KEY);
  } catch {
    return false;
  }
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = optOut;
  return true;
}
