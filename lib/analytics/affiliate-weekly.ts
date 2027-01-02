/** 주간 제휴 성과 집계 (순수 함수, 날짜는 모두 KST YYYY-MM-DD). */
import {
  AFFILIATE_EXPERIMENTS,
  sourceMatchesVariant,
  type AffiliateExperimentKey,
} from "@/lib/affiliate/experiments";

export const AFFILIATE_WEEKS = 8;
const DAY_MS = 86_400_000;

export type CoupangReportRow = {
  date: string;
  subId: string;
  gmv: number;
  commission: number;
  orderId: string | null;
};

export type CoupangReports = {
  through: string;
  fetchedAt: string;
  commission: CoupangReportRow[];
  orders: CoupangReportRow[];
  cancels: CoupangReportRow[];
};

export type CoupangRevenueResult =
  | { status: "ok"; reports: CoupangReports }
  | { status: "unconfigured" }
  | { status: "error"; message: string };

export type RevenueAgg = { orders: number; cancels: number; gmv: number; commission: number };

export type AffiliateWeekRow = {
  start: string;
  end: string;
  clicks: number | null;
  /** 수익 집계가 닿은 마지막 날 (없으면 null) */
  revenueThrough: string | null;
  revenue: RevenueAgg | null;
  revenuePerClick: number | null;
};

export type AffiliateClickInput = {
  byDay: { day: string; clicks: number }[];
  bySource: { source: string; clicks: number }[];
  byPage: { page: string; clicks: number }[];
  total: number;
  excludedBots: number;
};

export function kstToday(now = Date.now()): string {
  return new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
}

export function addDays(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekStart(ymd: string): string {
  const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return addDays(ymd, -((dow + 6) % 7));
}

export function affiliateRange(now = Date.now()): { from: string; to: string } {
  const to = kstToday(now);
  return { from: addDays(weekStart(to), -7 * (AFFILIATE_WEEKS - 1)), to };
}

/** 쿠팡 리포트는 매일 15시(KST)에 전일분을 갱신한다. 여유를 두고 16시 기준으로 자른다. */
export function revenueCutoff(now = Date.now()): string {
  const hour = new Date(now + 9 * 3_600_000).getUTCHours();
  return addDays(kstToday(now), hour >= 16 ? -1 : -2);
}

function num(v: unknown, field: string): number {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) throw new Error(`리포트 ${field} 형식 오류`);
  return n;
}

export function parseReportRow(raw: unknown, needsOrderId: boolean): CoupangReportRow {
  if (!raw || typeof raw !== "object") throw new Error("리포트 행 형식 오류");
  const r = raw as Record<string, unknown>;
  const m = String(r.date ?? "").match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
  if (!m) throw new Error("리포트 date 형식 오류");
  const orderId = r.orderId == null || r.orderId === "" ? null : String(r.orderId);
  if (needsOrderId && !orderId) throw new Error("리포트 orderId 형식 오류");
  return {
    date: `${m[1]}-${m[2]}-${m[3]}`,
    subId: r.subId == null ? "" : String(r.subId).trim(),
    gmv: num(r.gmv, "gmv"),
    commission: num(r.commission, "commission"),
    orderId,
  };
}

/** 거래액·수수료는 취소가 이미 반영된 수익 리포트 기준, 건수는 주문번호 중복 제거. */
function aggregate(reports: CoupangReports, keyOf: (r: CoupangReportRow) => string): Map<string, RevenueAgg> {
  const acc = new Map<string, { o: Set<string>; c: Set<string>; gmv: number; commission: number }>();
  const get = (r: CoupangReportRow) => {
    const k = keyOf(r);
    let a = acc.get(k);
    if (!a) acc.set(k, (a = { o: new Set(), c: new Set(), gmv: 0, commission: 0 }));
    return a;
  };
  for (const r of reports.commission) {
    const a = get(r);
    a.gmv += r.gmv;
    a.commission += r.commission;
  }
  for (const r of reports.orders) get(r).o.add(r.orderId!);
  for (const r of reports.cancels) get(r).c.add(r.orderId!);
  return new Map(
    [...acc].map(([k, a]) => [k, { orders: a.o.size, cancels: a.c.size, gmv: a.gmv, commission: a.commission }]),
  );
}

export function buildAffiliateWeekly(input: {
  from: string;
  to: string;
  clicks: AffiliateClickInput | null;
  revenue: CoupangRevenueResult;
}) {
  const { from, to, clicks, revenue } = input;
  const reports = revenue.status === "ok" ? revenue.reports : null;
  const byWeek = reports ? aggregate(reports, (r) => weekStart(r.date)) : null;

  const weeks: AffiliateWeekRow[] = [];
  for (let start = weekStart(to); start >= from; start = addDays(start, -7)) {
    const end = addDays(start, 6);
    const days = clicks?.byDay.filter((d) => d.day >= start && d.day <= end) ?? null;
    const sum = (list: { clicks: number }[]) => list.reduce((s, d) => s + d.clicks, 0);
    const through = reports && reports.through >= start ? (reports.through < end ? reports.through : end) : null;
    const agg = through ? (byWeek!.get(start) ?? { orders: 0, cancels: 0, gmv: 0, commission: 0 }) : null;
    const covered = through && days ? sum(days.filter((d) => d.day <= through)) : 0;
    weeks.push({
      start,
      end,
      clicks: days ? sum(days) : null,
      revenueThrough: through,
      revenue: agg,
      revenuePerClick: agg && covered > 0 ? agg.commission / covered : null,
    });
  }

  const bySubId = reports
    ? [...aggregate(reports, (r) => r.subId)]
        .map(([subId, agg]) => ({ subId, ...agg }))
        .sort((a, b) => b.commission - a.commission)
    : [];

  const experiments = (Object.keys(AFFILIATE_EXPERIMENTS) as AffiliateExperimentKey[]).map((key) => {
    const exp = AFFILIATE_EXPERIMENTS[key];
    const variants = exp.variants.map((v) => ({
      id: v.id as string,
      label: v.label as string,
      clicks: (clicks?.bySource ?? [])
        .filter((s) => sourceMatchesVariant(s.source, key, v.id))
        .reduce((s, x) => s + x.clicks, 0),
    }));
    return { key, title: exp.title as string, variants, total: variants.reduce((s, v) => s + v.clicks, 0) };
  });

  return { from, to, clicks, revenue, weeks, bySubId, experiments };
}

export type AffiliateWeekly = ReturnType<typeof buildAffiliateWeekly>;
