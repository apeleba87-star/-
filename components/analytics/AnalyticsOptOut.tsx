"use client";

import { useEffect, useState } from "react";

import { clearAnalyticsStorage, isAnalyticsOptedOut, setAnalyticsOptOut } from "@/lib/analytics/consent";
import { shutdownPostHog } from "@/lib/analytics/posthog-client";

export default function AnalyticsOptOut() {
  const [optedOut, setOptedOut] = useState<boolean | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const off = isAnalyticsOptedOut();
    // 새로고침 직전에 다시 저장된 식별자를 정리한다
    if (off) clearAnalyticsStorage();
    setOptedOut(off);
  }, []);

  function toggle() {
    const next = !optedOut;
    if (!setAnalyticsOptOut(next)) {
      setError(true);
      return;
    }
    if (next) shutdownPostHog();
    setOptedOut(next);
    // 이미 실행 중인 분석 스크립트를 정리한다
    window.location.reload();
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-300 p-4">
      <p className="text-sm text-slate-800" role="status">
        {optedOut === null ? "설정 확인 중" : optedOut ? "이 브라우저에서는 이용 분석을 수집하지 않습니다." : "이 브라우저에서 이용 분석이 켜져 있습니다."}
      </p>
      <button
        type="button"
        onClick={toggle}
        disabled={optedOut === null}
        className="min-h-11 rounded-md border border-slate-800 px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
      >
        {optedOut ? "다시 허용하기" : "수집 거부하기"}
      </button>
      {error ? (
        <p className="w-full text-sm text-red-700">브라우저 저장소가 차단되어 설정을 저장하지 못했습니다. 아래 브라우저 설정으로 쿠키를 차단해 주세요.</p>
      ) : null}
    </div>
  );
}
