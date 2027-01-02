/**
 * 구매(`/go/buy`)·광고 공통 방문자/세션 ID.
 * 서버 로그는 쿠키를 읽으므로 storage와 쿠키를 같이 맞춘다.
 */

import { BUY_SOURCE_COOKIE, BUY_SOURCE_PAGE_COOKIE } from "@/lib/affiliate/click-filter";
import { isAnalyticsOptedOut } from "@/lib/analytics/consent";

const SESSION_KEY = "ad_session_id";
const VISITOR_KEY = "ad_visitor_id";

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]!) : null;
}

function writeCookie(name: string, value: string, maxAgeSec: number): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
}

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined" || isAnalyticsOptedOut()) return "";
  let id =
    sessionStorage.getItem(SESSION_KEY) ||
    readCookie(SESSION_KEY) ||
    "";
  if (!id) id = uuid();
  sessionStorage.setItem(SESSION_KEY, id);
  writeCookie(SESSION_KEY, id, 60 * 60 * 12); // 12h
  return id;
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined" || isAnalyticsOptedOut()) return "";
  let id =
    localStorage.getItem(VISITOR_KEY) ||
    readCookie(VISITOR_KEY) ||
    "";
  if (!id) id = uuid();
  localStorage.setItem(VISITOR_KEY, id);
  writeCookie(VISITOR_KEY, id, 60 * 60 * 24 * 365); // 1y
  return id;
}

/** 같은 링크를 여러 위치에서 쓸 때 실제 누른 위치를 남긴다 */
export function rememberBuySource(source: string | null | undefined): void {
  writeCookie(BUY_SOURCE_COOKIE, source ?? "", source ? 60 : 0);
}

/** 구매 클릭 직전 호출 — 서버 `/go/buy` 로그에 세션이 실리게 함 */
export function ensureVisitorCookies(): { sessionId: string; visitorId: string } {
  if (typeof window !== "undefined") {
    writeCookie(BUY_SOURCE_PAGE_COOKIE, window.location.pathname, 60);
  }
  return {
    sessionId: getOrCreateSessionId(),
    visitorId: getOrCreateVisitorId(),
  };
}
