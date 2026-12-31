"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

declare global {
  interface Window {
    wcs?: { inflow?: () => void };
    wcs_do?: () => void;
  }
}

function NaverAnalyticsRouteHitsInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const first = useRef(true);
  const query = searchParams?.toString() ?? "";

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (typeof window.wcs_do === "function") window.wcs_do();
  }, [pathname, query]);

  return null;
}

export default function NaverAnalyticsRouteHits() {
  return (
    <Suspense fallback={null}>
      <NaverAnalyticsRouteHitsInner />
    </Suspense>
  );
}
