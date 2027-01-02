import Link from "next/link";
import { Suspense } from "react";
import { AffiliateSlotSection, AffiliateWeeklySection } from "@/components/admin/AffiliateGrowthSection";
import { redirect } from "next/navigation";
import { loadGrowthScoreboard } from "@/lib/analytics/growth-scoreboard";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

async function requireGrowthViewer() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/growth");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "editor") redirect("/?admin_required=1");
}

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function num(value: number, digits = 0): string {
  return value.toLocaleString("ko-KR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

export default async function AdminGrowthPage() {
  await requireGrowthViewer();
  const board = await loadGrowthScoreboard(28);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">주간 성장 성과</h1>
        <p className="mt-1 text-sm text-slate-500">
          최근 28일 랜딩, 재방문, 구매 클릭, Google 검색어를 봅니다. 고칠 페이지는 유입이 있는데 다음으로 잘 안 넘어가는 곳입니다.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">재방문 비중</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{pct(board.users.returningShare)}</p>
          <p className="mt-1 text-xs text-slate-500">
            재방문 {num(board.users.returningUsers)} / 신규 {num(board.users.newUsers)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">구매 클릭</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{num(board.buyClicks.total)}</p>
          <p className="mt-1 text-xs text-slate-500">
            {board.gaRange.from} ~ {board.gaRange.to}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">GA4</p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            {board.google.gaConnected ? "연결됨" : "연결 필요"}
          </p>
          <p className="mt-1 text-xs text-slate-500">{board.google.gaError || "랜딩·재방문 조회"}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Search Console</p>
          <p className="mt-1 text-lg font-bold text-slate-900">
            {board.google.gscConnected ? "연결됨" : "연결 필요"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {board.google.gscSiteUrl || board.google.gscError || "검색어·페이지 조회"}
          </p>
        </div>
      </section>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        {board.naverNote}
      </p>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">이번 주 고칠 페이지</h2>
        {board.fixCandidates.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            {board.google.gaConnected
              ? "기준에 해당하는 페이지가 없습니다."
              : "GA4가 연결되면 고칠 페이지가 여기에 나옵니다."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 font-semibold text-slate-700">페이지</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">세션</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">세션당 페이지</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">이유</th>
                </tr>
              </thead>
              <tbody>
                {board.fixCandidates.map((row) => (
                  <tr key={row.path} className="border-b border-slate-100">
                    <td className="px-4 py-2.5">
                      <Link href={row.path.split("?")[0] || "/"} className="text-sky-700 underline" target="_blank">
                        {row.path}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.sessions)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.pagesPerSession, 2)}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">랜딩 상위</h2>
        {board.landings.length === 0 ? (
          <p className="text-sm text-slate-500">GA4 랜딩 데이터가 없습니다.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 font-semibold text-slate-700">페이지</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">구분</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">세션</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">세션당 페이지</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">반송</th>
                </tr>
              </thead>
              <tbody>
                {board.landings.slice(0, 20).map((row) => (
                  <tr key={row.path} className="border-b border-slate-100">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.path}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.segment}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.sessions)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.pagesPerSession, 2)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{pct(row.bounceRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Google 검색어 × 페이지</h2>
        <p className="mb-3 text-xs text-slate-500">
          Search Console 확정 데이터 {board.gscRange.from} ~ {board.gscRange.to}
        </p>
        {board.search.queryPages.length === 0 ? (
          <p className="text-sm text-slate-500">Search Console 데이터가 없습니다.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 font-semibold text-slate-700">검색어</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">페이지</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">클릭</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">노출</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">순위</th>
                </tr>
              </thead>
              <tbody>
                {board.search.queryPages.map((row) => (
                  <tr key={`${row.query}-${row.page}`} className="border-b border-slate-100">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{row.query}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.page.replace("https://www.cleanidex.co.kr", "")}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.clicks)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.impressions)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.position, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">유입 경로</h2>
        {board.sources.length === 0 ? (
          <p className="text-sm text-slate-500">유입 경로 데이터가 없습니다.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 font-semibold text-slate-700">소스</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">매체</th>
                  <th className="px-4 py-3 font-semibold text-slate-700">세션</th>
                </tr>
              </thead>
              <tbody>
                {board.sources.map((row) => (
                  <tr key={`${row.source}-${row.medium}`} className="border-b border-slate-100">
                    <td className="px-4 py-2.5">{row.source}</td>
                    <td className="px-4 py-2.5 text-slate-600">{row.medium}</td>
                    <td className="px-4 py-2.5 tabular-nums">{num(row.sessions)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Suspense fallback={<p className="text-sm text-slate-500">주간 제휴 성과를 불러오는 중…</p>}>
        <AffiliateWeeklySection />
      </Suspense>
      <Suspense fallback={null}>
        <AffiliateSlotSection />
      </Suspense>
    </div>
  );
}
