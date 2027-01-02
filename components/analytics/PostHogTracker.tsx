"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { syncPostHog, watchScrollDepth } from "@/lib/analytics/posthog-client";

export default function PostHogTracker() {
  const pathname = usePathname();
  useEffect(() => {
    syncPostHog();
    return watchScrollDepth();
  }, [pathname]);
  return null;
}
