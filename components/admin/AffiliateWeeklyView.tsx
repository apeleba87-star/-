import type { ReactNode } from "react";
import AffiliateClickPages from "@/components/admin/AffiliateClickPages";
import type { AffiliateWeekly, RevenueAgg } from "@/lib/analytics/affiliate-weekly";

const num = (v: number) => Math.round(v).toLocaleString("ko-KR");
const won = (v: number) => `${num(v)}원`;
const th = "whitespace-nowrap px-4 py-3 font-semibold text-slate-700";
const td = "whitespace-nowrap px-4 py-2.5 tabular-nums text-slate-700";
const notice = "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950";
const keys = "COUPANG_PARTNERS_ACCESS_KEY / COUPANG_PARTNERS_SECRET_KEY";

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {head.map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const revenueHead = ["주문", "취소", "거래액(GMV)", "수수료"];

function RevenueCells({ r }: { r: RevenueAgg | null }) {
  const cells = r ? [num(r.orders), num(r.cancels), won(r.gmv), won(r.commission)] : ["—", "—", "—", "—"];
  return (
    <>
      {cells.map((c, i) => (
        <td key={i} className={td}>
          {c}
        </td>
      ))}
    </>
  );
}

export default function AffiliateWeeklyView({ data }: { data: AffiliateWeekly }) {
  const { clicks, revenue, weeks, bySubId, experiments } = data;
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">주간 제휴 성과</h2>
          <p className="mt-1 text-sm text-slate-500">
            최근 {weeks.length}주 ({data.from} ~ {data.to}), 월~일 KST 기준
            {clicks && ` · 클릭 ${num(clicks.total)}회 · 제외한 봇 클릭 ${num(clicks.excludedBots)}회`}
          </p>
        </div>

        {!clicks && <p className={notice}>클릭 데이터를 불러오지 못했습니다.</p>}
        {clicks && clicks.total + clicks.excludedBots >= 20000 && (
          <p className={notice}>클릭 기록이 조회 한도(20,000건)에 닿아 오래된 주의 클릭이 빠졌을 수 있습니다.</p>
        )}
        {revenue.status === "unconfigured" && (
          <p className={notice}>
            수익 데이터를 보려면 쿠팡 파트너스 API 키({keys})를 설정해야 합니다. 지금은 클릭만 표시합니다.
          </p>
        )}
        {revenue.status === "error" && (
          <p className={notice}>
            쿠팡 수익 리포트를 불러오지 못해 클릭만 표시합니다 ({revenue.message}). API 키({keys})와 호출 한도를
            확인해 주세요. 약 15분 뒤 다시 조회합니다.
          </p>
        )}

        <Table head={["주간", "클릭(봇 제외)", ...revenueHead, "클릭당 수익"]}>
          {weeks.map((w) => (
            <tr key={w.start} className="border-b border-slate-100">
              <td className={td}>
                {w.start} ~ {w.end.slice(5)}
                {w.end >= data.to && <span className="ml-1 text-xs text-slate-400">진행 중</span>}
                {revenue.status === "ok" && w.revenueThrough !== w.end && (
                  <div className="text-xs text-slate-400">
                    {w.revenueThrough ? `수익은 ${w.revenueThrough.slice(5)}까지` : "수익 집계 전"}
                  </div>
                )}
              </td>
              <td className={td}>{w.clicks == null ? "—" : num(w.clicks)}</td>
              <RevenueCells r={w.revenue} />
              <td className={td}>{w.revenuePerClick == null ? "—" : won(w.revenuePerClick)}</td>
            </tr>
          ))}
        </Table>
        {revenue.status === "ok" && (
          <p className="text-xs text-slate-500">
            수익은 쿠팡 파트너스 계정 전체 실적({revenue.reports.through}까지, 최대 6시간 캐시)입니다. 거래액·수수료는
            취소가 반영된 수익 리포트 기준이고, 주문·취소는 주문번호 기준 건수입니다. 클릭당 수익은 수수료를 같은
            기간의 사이트 클릭으로 나눈 값입니다.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">쿠팡 subId별 수익</h2>
        <p className="text-sm text-slate-500">
          기존 단축 링크에는 subId가 없습니다. 채널별 수익을 보려면 subId를 넣어 새로 만든 링크가 필요합니다.
        </p>
        {revenue.status !== "ok" ? (
          <p className="text-sm text-slate-500">수익 데이터를 불러오면 표시됩니다.</p>
        ) : bySubId.length === 0 ? (
          <p className="text-sm text-slate-500">해당 기간 실적이 없습니다.</p>
        ) : (
          <Table head={["subId", ...revenueHead]}>
            {bySubId.map((r) => (
              <tr key={r.subId} className="border-b border-slate-100">
                <td className={td}>{r.subId || "(subId 없음)"}</td>
                <RevenueCells r={r} />
              </tr>
            ))}
          </Table>
        )}
      </section>

      {clicks && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">제휴 실험 결과</h2>
            <p className="text-sm text-slate-500">
              그룹별 클릭 수입니다. 노출 수는 GA4 <code>affiliate_exposure</code> 이벤트(experiment, variant)에서
              확인하세요.
            </p>
            <Table head={["실험", "그룹", "클릭", "클릭 비중"]}>
              {experiments.flatMap((e) =>
                e.variants.map((v, i) => (
                  <tr key={`${e.key}:${v.id}`} className="border-b border-slate-100">
                    {i === 0 && (
                      <td rowSpan={e.variants.length} className={td}>
                        {e.title}
                      </td>
                    )}
                    <td className={td}>{v.label}</td>
                    <td className={td}>{num(v.clicks)}</td>
                    <td className={td}>{e.total ? `${((v.clicks / e.total) * 100).toFixed(1)}%` : "—"}</td>
                  </tr>
                )),
              )}
            </Table>
          </section>
          <AffiliateClickPages title="클릭이 많은 출발 페이지" rows={clicks.byPage} limit={15} />
        </>
      )}
    </div>
  );
}
