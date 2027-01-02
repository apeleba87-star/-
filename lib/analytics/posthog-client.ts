/** PostHog 익명 행동 분석. identify()를 호출하지 않고, 로그인한 상태에서는 수집하지 않는다. */

import type { CaptureResult, PostHog } from "posthog-js";

import { clearAnalyticsStorage, isAnalyticsOptedOut } from "@/lib/analytics/consent";
import {
  POSTHOG_ENABLED,
  POSTHOG_HOST,
  POSTHOG_KEY,
  isTrackablePath,
  sanitizeAnalyticsProps,
  sanitizeAnalyticsUrl,
} from "@/lib/analytics/posthog-config";

type Props = Record<string, string | number | boolean>;

let client: PostHog | null = null;
let loading = false;
let lastPage: string | null = null;
let watching = false;
const queue: [string, Props][] = [];

function isAllowedHost(): boolean {
  const host = window.location.hostname;
  return host === "www.cleanidex.co.kr" || host === "cleanidex.co.kr" || process.env.NODE_ENV === "development";
}

function hasAuthSession(): boolean {
  return /(?:^|;\s*)sb-[^=]+-auth-token(?:\.\d+)?=/.test(document.cookie);
}

function canCollect(): boolean {
  return (
    POSTHOG_ENABLED &&
    typeof window !== "undefined" &&
    isAllowedHost() &&
    !isAnalyticsOptedOut() &&
    !hasAuthSession() &&
    isTrackablePath(window.location.pathname)
  );
}

function beforeSend(event: CaptureResult | null): CaptureResult | null {
  if (!event || isAnalyticsOptedOut()) return null;
  if (event.event === "$snapshot") {
    const data = event.properties.$snapshot_data;
    if (Array.isArray(data)) {
      for (const item of data) {
        const d = item?.data;
        if (item?.type === 4 && typeof d?.href === "string") d.href = sanitizeAnalyticsUrl(d.href);
        if (item?.type === 5 && typeof d?.payload?.href === "string") d.payload.href = sanitizeAnalyticsUrl(d.payload.href);
      }
    }
    return event;
  }
  if (!canCollect()) return null;
  sanitizeAnalyticsProps(event.properties);
  if (event.$set) sanitizeAnalyticsProps(event.$set);
  if (event.$set_once) sanitizeAnalyticsProps(event.$set_once);
  return event;
}

function stopRecording() {
  if (client?.sessionRecordingStarted() || (client && !client.config.disable_session_recording)) {
    client?.stopSessionRecording();
  }
}

/** 화면 전환이 그려지기 전에 제외 화면 녹화를 멈춘다. */
function watchNavigation() {
  if (watching) return;
  watching = true;
  const check = (target: string | URL | null | undefined) => {
    if (target == null) return;
    try {
      const url = new URL(String(target), window.location.href);
      if (url.origin === window.location.origin && !isTrackablePath(url.pathname)) stopRecording();
    } catch {
      // 잘못된 주소
    }
  };
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method].bind(window.history);
    window.history[method] = (data: unknown, unused: string, url?: string | URL | null) => {
      check(url);
      original(data, unused, url);
    };
  }
  window.addEventListener("popstate", () => check(window.location.href), true);
  document.addEventListener(
    "click",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      check(a.href);
      // 이동이 취소된 경우 다시 켠다
      window.setTimeout(syncPostHog, 3000);
    },
    true,
  );
}

function load() {
  if (loading || client) return;
  loading = true;
  import("posthog-js")
    .then(({ default: posthog }) => {
      if (!canCollect()) return;
      watchNavigation();
      posthog.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        defaults: "2026-05-30",
        internal_or_test_user_hostname: null,
        person_profiles: "never",
        persistence: "localStorage",
        capture_pageview: false,
        capture_pageleave: true,
        autocapture: { dom_event_allowlist: ["click", "submit"], capture_copied_text: false },
        capture_heatmaps: true,
        capture_dead_clicks: true,
        capture_exceptions: false,
        capture_performance: false,
        enable_recording_console_log: false,
        mask_personal_data_properties: true,
        disable_surveys: true,
        disable_product_tours: true,
        disable_conversations: true,
        disable_web_experiments: true,
        advanced_disable_feature_flags: true,
        session_recording: {
          maskAllInputs: true,
          blockSelector: ".ph-no-capture, [contenteditable='true']",
          recordHeaders: false,
          recordBody: false,
          recordCrossOriginIframes: false,
          maskCapturedNetworkRequestFn: (req) => (req.isInitial ? { ...req, name: sanitizeAnalyticsUrl(req.name) } : null),
        },
        before_send: beforeSend,
      });
      client = posthog;
      syncPostHog();
    })
    .catch(() => {
      queue.length = 0;
    })
    .finally(() => {
      loading = false;
    });
}

/** 화면이 바뀔 때마다 호출 */
export function syncPostHog(): void {
  if (!POSTHOG_ENABLED || typeof window === "undefined") return;
  if (!canCollect()) {
    queue.length = 0;
    lastPage = null;
    stopRecording();
    return;
  }
  if (!client) {
    load();
    return;
  }
  if (client.config.disable_session_recording) client.startSessionRecording();
  const page = window.location.pathname;
  if (page !== lastPage) {
    lastPage = page;
    client.capture("$pageview");
  }
  for (const [name, props] of queue.splice(0)) client.capture(name, props);
}

export function capturePostHog(name: string, props: Props): void {
  if (!canCollect()) return;
  try {
    if (client) client.capture(name, props);
    else if (queue.length < 20) queue.push([name, props]);
  } catch {
    // ignore
  }
}

export function shutdownPostHog(): void {
  queue.length = 0;
  try {
    stopRecording();
    client?.opt_out_capturing();
    client?.set_config({ disable_persistence: true });
  } catch {
    // ignore
  }
  clearAnalyticsStorage();
}
