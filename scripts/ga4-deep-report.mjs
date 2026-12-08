/**
 * Deeper GA4 slices for Cleanidex retention analysis.
 * Usage: node scripts/ga4-deep-report.mjs <oauth-client.json> <propertyId> [days=28]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { google } from "googleapis";
import { BetaAnalyticsDataClient } from "@google-analytics/data";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOKEN_PATH = resolve(__dirname, ".cache/ga4-oauth-token.json");

function loadCfg(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  return raw.installed || raw.web || raw;
}

async function auth(cfg) {
  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret);
  if (!existsSync(TOKEN_PATH)) throw new Error("No cached OAuth token");
  oauth2.setCredentials(JSON.parse(readFileSync(TOKEN_PATH, "utf8")));
  const { credentials } = await oauth2.refreshAccessToken();
  oauth2.setCredentials(credentials);
  writeFileSync(TOKEN_PATH, JSON.stringify(credentials, null, 2));
  return oauth2;
}

function rows(report) {
  return (report.rows || []).map((r) => ({
    dims: (r.dimensionValues || []).map((d) => d.value),
    mets: (r.metricValues || []).map((m) => m.value),
  }));
}

function segment(path) {
  if (!path || path === "(not set)") return "other";
  if (path === "/") return "home";
  const m = path.match(/^\/([^/?#]+)/);
  return m ? m[1] : "other";
}

async function main() {
  const [, , oauthPath, propertyId, daysArg] = process.argv;
  const days = Number(daysArg || 28);
  const startDate = `${days}daysAgo`;
  const a = await auth(loadCfg(resolve(oauthPath)));
  const client = new BetaAnalyticsDataClient({ authClient: a });
  const property = `properties/${propertyId}`;
  const dateRanges = [{ startDate, endDate: "yesterday" }];

  const [landings] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "landingPagePlusQueryString" }],
    metrics: [
      { name: "sessions" },
      { name: "engagedSessions" },
      { name: "bounceRate" },
      { name: "averageSessionDuration" },
      { name: "screenPageViewsPerSession" },
    ],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 100,
  });

  const [pages] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "pagePath" }],
    metrics: [
      { name: "screenPageViews" },
      { name: "sessions" },
      { name: "engagementRate" },
      { name: "averageSessionDuration" },
      { name: "activeUsers" },
    ],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: 100,
  });

  const [devices] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "deviceCategory" }],
    metrics: [{ name: "sessions" }, { name: "engagedSessions" }, { name: "bounceRate" }],
  });

  const [countries] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "country" }],
    metrics: [{ name: "sessions" }, { name: "activeUsers" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 10,
  });

  const [sources] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "sessionSource" }, { name: "sessionMedium" }],
    metrics: [{ name: "sessions" }, { name: "engagedSessions" }, { name: "bounceRate" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 20,
  });

  const [users] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "newVsReturning" }],
    metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
  });

  const [channels] = await client.runReport({
    property,
    dateRanges,
    dimensions: [{ name: "sessionDefaultChannelGroup" }],
    metrics: [
      { name: "sessions" },
      { name: "engagedSessions" },
      { name: "bounceRate" },
      { name: "averageSessionDuration" },
    ],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
  });

  const landingRows = rows(landings);
  const bySeg = {};
  for (const r of landingRows) {
    const seg = segment(r.dims[0]);
    if (!bySeg[seg]) {
      bySeg[seg] = { sessions: 0, engaged: 0, bounceSum: 0, durSum: 0, ppvSum: 0, n: 0 };
    }
    const s = Number(r.mets[0]);
    bySeg[seg].sessions += s;
    bySeg[seg].engaged += Number(r.mets[1]);
    bySeg[seg].bounceSum += Number(r.mets[2]) * s;
    bySeg[seg].durSum += Number(r.mets[3]) * s;
    bySeg[seg].ppvSum += Number(r.mets[4]) * s;
    bySeg[seg].n += s;
  }
  const landingBySegment = Object.entries(bySeg)
    .map(([seg, v]) => ({
      segment: seg,
      sessions: v.sessions,
      engagedSessions: v.engaged,
      engagementRate: v.sessions ? v.engaged / v.sessions : 0,
      bounceRate: v.n ? v.bounceSum / v.n : 0,
      avgDurationSec: v.n ? v.durSum / v.n : 0,
      pagesPerSession: v.n ? v.ppvSum / v.n : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions);

  const pageRows = rows(pages);
  const pageBySeg = {};
  for (const r of pageRows) {
    const seg = segment(r.dims[0]);
    if (!pageBySeg[seg]) pageBySeg[seg] = { views: 0, sessions: 0, users: 0 };
    pageBySeg[seg].views += Number(r.mets[0]);
    pageBySeg[seg].sessions += Number(r.mets[1]);
    pageBySeg[seg].users += Number(r.mets[4]);
  }

  const out = {
    propertyId,
    range: `${startDate} → yesterday`,
    days,
    newVsReturning: rows(users),
    channels: rows(channels),
    devices: rows(devices),
    countries: rows(countries),
    sources: rows(sources),
    landingBySegment,
    pageViewsBySegment: Object.entries(pageBySeg)
      .map(([segment, v]) => ({ segment, ...v }))
      .sort((a, b) => b.views - a.views),
    topLandings: landingRows.slice(0, 40).map((r) => ({
      path: r.dims[0],
      segment: segment(r.dims[0]),
      sessions: Number(r.mets[0]),
      engaged: Number(r.mets[1]),
      bounceRate: Number(r.mets[2]),
      avgDurationSec: Number(r.mets[3]),
      pagesPerSession: Number(r.mets[4]),
    })),
    topPages: pageRows.slice(0, 40).map((r) => ({
      path: r.dims[0],
      segment: segment(r.dims[0]),
      views: Number(r.mets[0]),
      sessions: Number(r.mets[1]),
      engagementRate: Number(r.mets[2]),
      avgDurationSec: Number(r.mets[3]),
      users: Number(r.mets[4]),
    })),
  };

  mkdirSync(resolve(__dirname, ".cache"), { recursive: true });
  const outPath = resolve(__dirname, `.cache/ga4-deep-${days}d.json`);
  writeFileSync(outPath, JSON.stringify(out, null, 2));
  // Summary to stdout (full JSON is in the cache file)
  console.log(
    JSON.stringify(
      {
        range: out.range,
        newVsReturning: out.newVsReturning,
        channels: out.channels,
        devices: out.devices,
        sources: out.sources.slice(0, 10),
        landingBySegment: out.landingBySegment,
        pageViewsBySegment: out.pageViewsBySegment.slice(0, 15),
        topLandings: out.topLandings.slice(0, 15),
      },
      null,
      2
    )
  );
  console.log("\nSaved:", outPath);
}

main().catch((e) => {
  console.error(e?.response?.data || e);
  process.exit(1);
});
