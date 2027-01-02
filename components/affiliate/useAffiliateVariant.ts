"use client";

import { useEffect, useState } from "react";
import { trackGaEvent } from "@/lib/analytics/gtag";
import { setPostHogExperiment } from "@/lib/analytics/posthog-client";
import { getOrCreateVisitorId } from "@/lib/analytics/visitor-ids";
import { pickVariant, type AffiliateExperimentKey } from "@/lib/affiliate/experiments";

/** 마운트 전에는 null. `?exp=blog_place:mid` 로 미리보기 가능(노출 미집계). */
export function useAffiliateVariant(key: AffiliateExperimentKey, enabled = true,
  track = true,
): string | null {
  const [variant, setVariant] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const forced = new URLSearchParams(window.location.search)
      .getAll("exp")
      .map((v) => v.split(":"))
      .find(([k]) => k === key)?.[1];
    if (forced) {
      setVariant(forced);
      return;
    }
    let visitorId = "anon";
    try {
      visitorId = getOrCreateVisitorId() || "anon";
    } catch {
      // storage 차단
    }
    const picked = pickVariant(key, visitorId);
    setVariant(picked);
    setPostHogExperiment(key, picked);
    if (!track) return;
    const send = () =>
      trackGaEvent("affiliate_exposure", { experiment: key, variant: picked });
    // gtag 로드를 기다린다
    const t = window.setTimeout(send, 1500);
    return () => window.clearTimeout(t);
  }, [key, enabled, track]);

  return enabled ? variant : null;
}
