"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { syncPostHog } from "@/lib/analytics/posthog-client";

export default function PostHogTracker() {
  const pathname = usePathname();
  useEffect(() => {
    syncPostHog();
  }, [pathname]);
  return null;
}
