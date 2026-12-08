/**
 * 직접 수주 광고 성과 수집: 노출/클릭 이벤트 전송
 * 1단계: impression, click
 */

import { getOrCreateSessionId, getOrCreateVisitorId } from "@/lib/analytics/visitor-ids";

const EVENT_API = "/api/ads/event";

function getSessionId(): string {
  return getOrCreateSessionId();
}

function getVisitorId(): string {
  return getOrCreateVisitorId();
}

export type AdEventPayload = {
  event_type: "impression" | "viewable_impression" | "click" | "phone_click" | "website_click" | "inquiry_submit" | "quote_request_submit" | "kakao_click";
  campaign_id?: string | null;
  slot_key: string;
  session_id?: string | null;
  anon_visitor_id?: string | null;
  page_path?: string | null;
  referrer?: string | null;
  meta?: Record<string, unknown> | null;
};

export async function trackAdEvent(payload: AdEventPayload): Promise<void> {
  const body = {
    ...payload,
    session_id: payload.session_id ?? getSessionId(),
    anon_visitor_id: payload.anon_visitor_id ?? getVisitorId(),
    referrer: payload.referrer ?? (typeof document !== "undefined" ? document.referrer || null : null),
  };
  try {
    await fetch(EVENT_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch {
    // fire-and-forget
  }
}
