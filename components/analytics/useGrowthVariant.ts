"use client";

import { useEffect, useState } from "react";
import { capturePostHog, setPostHogExperiment } from "@/lib/analytics/posthog-client";
import { GROWTH_EXPERIMENTS, pickGrowthVariant, type GrowthExperimentKey } from "@/lib/analytics/growth-experiments";
import { getOrCreateVisitorId } from "@/lib/analytics/visitor-ids";

/** 배정된 그룹. 시작 전이거나 측정할 수 없는 방문자(로그인, 수집 거부)는 null이라 기존 화면을 본다. */
export function useGrowthVariant(key: GrowthExperimentKey, enabled = true): string | null {
  const [variant, setVariant] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const exp = GROWTH_EXPERIMENTS[key];
    const forced = new URLSearchParams(window.location.search)
      .getAll("exp")
      .map((v) => v.split(":"))
      .find(([k]) => k === key)?.[1];
    if (forced && (exp.variants as readonly string[]).includes(forced)) {
      setVariant(forced);
      return;
    }
    if (Date.now() < Date.parse(exp.startAt)) return;
    let id = "";
    try {
      id = getOrCreateVisitorId();
    } catch {
      return;
    }
    if (!id) return;
    const picked = pickGrowthVariant(key, id);
    if (!setPostHogExperiment(key, picked)) return;
    setVariant(picked);
    capturePostHog("experiment_exposure", { experiment: key, variant: picked });
  }, [key, enabled]);

  return enabled ? variant : null;
}
