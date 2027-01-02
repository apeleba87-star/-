import fs from "fs";
import path from "path";
import { createRequire } from "module";

// 방문자 행동 기준선 (읽기 전용). 사용: npx tsx scripts/behavior-report.ts [일수=28]
// 결과는 scripts/.cache/behavior-report.json 에도 저장한다.
process.loadEnvFile(path.join(process.cwd(), ".env.local"));

const req = createRequire(path.join(process.cwd(), "package.json"));
const Module = req("module");
const origLoad = Module._load;
Module._load = function (name: string, ...rest: unknown[]) {
  return name === "server-only" ? {} : origLoad.call(this, name, ...rest);
};

const PROD = { filter: { fieldName: "hostName", stringFilter: { value: "www.cleanidex.co.kr" } } };
type Row = { d: string[]; m: number[] };
const r1 = (n: number) => Math.round(n * 10) / 10;
const decode = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};
const segment = (p: string | null) => {
  if (!p || !p.startsWith("/")) return "other";
  return p.split(/[/?#]/)[1] || "home";
};

function tally<T>(rows: T[], key: (r: T) => string, top = 15) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, top);
}

async function main() {
  const days = Number(process.argv[2] || 28);
  const auth = req("./lib/analytics/google-growth-auth.ts");
  const { createServiceSupabase } = await import("../lib/supabase-server");
  const { isBotUserAgent } = await import("../lib/affiliate/click-filter");

  const a = await auth.getGoogleGrowthAccessToken(auth.GROWTH_GOOGLE_SCOPES[0]);
  if (!a.ok) throw new Error("GA4 연결 실패: node scripts/growth-google-connect.mjs 로 다시 연결하세요.");

  const ga = async (dims: string[], mets: string[], extra: { limit?: number; dimensionFilter?: object } = {}): Promise<Row[]> => {
    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${auth.getGa4PropertyId()}:runReport`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${a.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: "yesterday" }],
          dimensions: dims.map((name) => ({ name })),
          metrics: mets.map((name) => ({ name })),
          orderBys: [{ metric: { metricName: mets[0] }, desc: true }],
          limit: 5000,
          ...extra,
          // 로컬 개발 접속을 뺀다
          dimensionFilter: extra.dimensionFilter
            ? { andGroup: { expressions: [PROD, extra.dimensionFilter] } }
            : PROD,
        }),
      },
    );
    const j = await res.json();
    if (!res.ok) throw new Error(j.error?.message ?? `GA4 ${res.status}`);
    return (j.rows ?? []).map((r: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }) => ({
      d: (r.dimensionValues ?? []).map((v) => decode(v.value)),
      m: r.metricValues.map((v) => Number(v.value)),
    }));
  };

  const S = ["sessions", "engagedSessions", "screenPageViews", "userEngagementDuration"];
  const fmt = (key: string, [s = 0, e = 0, v = 0, t = 0]: number[]) => ({
    key,
    sessions: s,
    engagedPct: s ? r1((e / s) * 100) : 0,
    pagesPerSession: s ? Math.round((v / s) * 100) / 100 : 0,
    engagedSec: s ? Math.round(t / s) : 0,
  });
  const eventIs = (value: string) => ({ filter: { fieldName: "eventName", stringFilter: { value } } });

  const [total, devices, sources, landings, events, pages, scrolled, refs] = await Promise.all([
    ga([], S),
    ga(["deviceCategory"], S),
    ga(["sessionSource"], S, { limit: 8 }),
    ga(["landingPage"], S),
    ga(["eventName"], ["eventCount"]),
    ga(["pagePath"], ["screenPageViews"]),
    ga(["pagePath"], ["eventCount"], { dimensionFilter: eventIs("scroll") }),
    ga(["pagePath", "pageReferrer"], ["screenPageViews"], {
      dimensionFilter: { filter: { fieldName: "pageReferrer", stringFilter: { matchType: "CONTAINS", value: "cleanidex.co.kr" } } },
    }),
  ]);

  const seg = new Map<string, number[]>();
  for (const r of landings) {
    const k = segment(r.d[0]!);
    const cur = seg.get(k) ?? [0, 0, 0, 0];
    seg.set(k, cur.map((c, i) => c + r.m[i]!));
  }

  const scrollMap = new Map(scrolled.map((r) => [r.d[0]!, r.m[0]!]));
  const segScroll = new Map<string, [number, number]>();
  for (const r of pages) {
    const k = segment(r.d[0]!);
    const c = segScroll.get(k) ?? [0, 0];
    segScroll.set(k, [c[0] + r.m[0]!, c[1] + (scrollMap.get(r.d[0]!) ?? 0)]);
  }

  const flows = new Map<string, number>();
  for (const r of refs) {
    let from = "";
    try {
      from = decode(new URL(r.d[1]!).pathname);
    } catch {
      continue;
    }
    if (from === r.d[0]) continue;
    const k = `${segment(from)} -> ${segment(r.d[0]!)}`;
    flows.set(k, (flows.get(k) ?? 0) + r.m[0]!);
  }

  const sb = createServiceSupabase();
  const since = new Date(Date.now() - days * 864e5).toISOString();
  type Click = { product_id: string; source: string | null; page_path: string | null; user_agent: string | null; session_id: string | null; created_at: string };
  const clicks: Click[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb
      .from("product_sales_clicks")
      .select("product_id,source,page_path,user_agent,session_id,created_at")
      .gte("created_at", since)
      .order("created_at")
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    clicks.push(...((data ?? []) as Click[]));
    if (!data || data.length < 1000) break;
  }
  const human = clicks.filter((c) => !isBotUserAgent(c.user_agent));

  const report = {
    generatedAt: new Date().toISOString(),
    days,
    total: fmt("all", total[0]?.m ?? []),
    devices: devices.map((r) => fmt(r.d[0]!, r.m)),
    sources: sources.map((r) => fmt(r.d[0]!, r.m)),
    landingSegments: [...seg].sort((x, y) => y[1][0]! - x[1][0]!).slice(0, 12).map(([k, m]) => fmt(k, m)),
    topLandings: landings.slice(0, 20).map((r) => fmt(r.d[0]!, r.m)),
    events: events.map((r) => [r.d[0], r.m[0]]),
    scroll90: [...segScroll]
      .sort((x, y) => y[1][0] - x[1][0])
      .slice(0, 10)
      .map(([k, [v, s]]) => ({ key: k, views: v, scrollPct: r1((s / v) * 100) })),
    flows: [...flows].sort((x, y) => y[1] - x[1]).slice(0, 15),
    buyClicks: {
      all: clicks.length,
      human: human.length,
      withSession: human.filter((c) => c.session_id).length,
      bySource: tally(human, (c) => c.source ?? "(none)"),
      bySegment: tally(human, (c) => segment(c.page_path)),
      byPage: tally(human, (c) => decode(c.page_path ?? "(none)"), 10),
      byProduct: tally(human, (c) => c.product_id, 10),
    },
  };

  const out = path.join(process.cwd(), "scripts", ".cache", "behavior-report.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  for (const [k, v] of Object.entries(report)) {
    console.log(`\n## ${k}`);
    if (Array.isArray(v)) for (const row of v) console.log(JSON.stringify(row));
    else console.log(JSON.stringify(v));
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
