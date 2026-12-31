/**
 * Pull the weekly growth scoreboard after Google OAuth is connected.
 * Usage: node scripts/growth-weekly-report.mjs [days=28]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = resolve(__dirname, ".cache");
const TOKEN_PATH = resolve(CACHE_DIR, "growth-oauth-token.json");
const CLIENT_PATH = resolve(CACHE_DIR, "growth-oauth-client.json");
const PROPERTY_ID = process.env.GA4_PROPERTY_ID || "530239262";

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function ymd(date) {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(base, days) {
  const next = new Date(base);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function kstToday() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function segmentOf(path) {
  if (!path || path === "(not set)") return "other";
  const clean = path.split("?")[0] || path;
  if (clean === "/") return "home";
  const match = clean.match(/^\/([^/?#]+)/);
  return match ? match[1] : "other";
}

async function refreshToken() {
  if (!existsSync(TOKEN_PATH) || !existsSync(CLIENT_PATH)) {
    throw new Error("먼저 node scripts/growth-google-connect.mjs <oauth-client.json> 로 연결하세요.");
  }
  const token = readJson(TOKEN_PATH);
  const raw = readJson(CLIENT_PATH);
  const cfg = raw.installed || raw.web || raw;
  const body = new URLSearchParams({
    client_id: cfg.client_id,
    client_secret: cfg.client_secret,
    refresh_token: token.refresh_token,
    grant_type: "refresh_token",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "token refresh failed");
  }
  writeFileSync(
    TOKEN_PATH,
    JSON.stringify({ ...token, ...json, refresh_token: json.refresh_token || token.refresh_token }, null, 2)
  );
  return json.access_token;
}

async function googleJson(accessToken, url, init) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || `Google API ${res.status}`);
  return json;
}

async function runGa(accessToken, body) {
  const report = await googleJson(
    accessToken,
    `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY_ID}:runReport`,
    { method: "POST", body: JSON.stringify(body) }
  );
  return (report.rows || []).map((row) => ({
    dims: (row.dimensionValues || []).map((d) => d.value || ""),
    mets: (row.metricValues || []).map((m) => Number(m.value || 0)),
  }));
}

async function main() {
  const days = Number(process.argv[2] || 28);
  const accessToken = await refreshToken();
  const today = kstToday();
  const gaTo = ymd(addUtcDays(today, -1));
  const gaFrom = ymd(addUtcDays(today, -days));
  const gscTo = ymd(addUtcDays(today, -3));
  const gscFrom = ymd(addUtcDays(today, -(days + 2)));

  const dateRanges = [{ startDate: gaFrom, endDate: gaTo }];
  const [users, sources, landings] = await Promise.all([
    runGa(accessToken, {
      dateRanges,
      dimensions: [{ name: "newVsReturning" }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }],
    }),
    runGa(accessToken, {
      dateRanges,
      dimensions: [{ name: "sessionSource" }, { name: "sessionMedium" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 12,
    }),
    runGa(accessToken, {
      dateRanges,
      dimensions: [{ name: "landingPagePlusQueryString" }],
      metrics: [
        { name: "sessions" },
        { name: "engagedSessions" },
        { name: "bounceRate" },
        { name: "screenPageViewsPerSession" },
      ],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 80,
    }),
  ]);

  const landingRows = landings.map((row) => ({
    path: row.dims[0] || "/",
    segment: segmentOf(row.dims[0] || "/"),
    sessions: row.mets[0],
    engagedSessions: row.mets[1],
    bounceRate: row.mets[2],
    pagesPerSession: row.mets[3],
  }));

  const sitesJson = await googleJson(accessToken, "https://www.googleapis.com/webmasters/v3/sites");
  const sites = (sitesJson.siteEntry || []).filter((site) => site.permissionLevel !== "siteUnverifiedUser");
  const siteUrl =
    sites.find((site) => site.siteUrl === "sc-domain:cleanidex.co.kr")?.siteUrl ||
    sites.find((site) => String(site.siteUrl).includes("www.cleanidex.co.kr"))?.siteUrl ||
    sites.find((site) => String(site.siteUrl).includes("cleanidex.co.kr"))?.siteUrl ||
    null;

  let search = { siteUrl, queries: [], pages: [], queryPages: [], error: null };
  if (!siteUrl) {
    search.error = "Search Console에서 클린아이덱스 속성을 찾지 못했습니다.";
  } else {
    const query = async (dimensions, rowLimit) => {
      const json = await googleJson(
        accessToken,
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: "POST",
          body: JSON.stringify({
            startDate: gscFrom,
            endDate: gscTo,
            dimensions,
            dataState: "final",
            rowLimit,
          }),
        }
      );
      return json.rows || [];
    };
    try {
      const [queries, pages, queryPages] = await Promise.all([
        query(["query"], 25),
        query(["page"], 25),
        query(["query", "page"], 40),
      ]);
      search = { siteUrl, queries, pages, queryPages, error: null };
    } catch (error) {
      search.error = error instanceof Error ? error.message : String(error);
    }
  }

  const newUsers = users.find((row) => row.dims[0] === "new")?.mets[0] || 0;
  const returningUsers = users.find((row) => row.dims[0] === "returning")?.mets[0] || 0;
  const userTotal = newUsers + returningUsers;
  const out = {
    generatedAt: new Date().toISOString(),
    gaRange: { from: gaFrom, to: gaTo },
    gscRange: { from: gscFrom, to: gscTo },
    users: {
      newUsers,
      returningUsers,
      returningShare: userTotal ? returningUsers / userTotal : 0,
    },
    sources: sources.map((row) => ({
      source: row.dims[0],
      medium: row.dims[1],
      sessions: row.mets[0],
    })),
    landings: landingRows.slice(0, 20),
    fixCandidates: landingRows
      .filter((row) => {
        if (row.sessions < 8) return false;
        if (row.segment === "blog" || row.segment === "solutions") return row.pagesPerSession < 1.8;
        if (row.segment === "home") return row.bounceRate >= 0.5;
        return false;
      })
      .slice(0, 10),
    search,
  };

  mkdirSync(CACHE_DIR, { recursive: true });
  const outPath = resolve(CACHE_DIR, `growth-weekly-${days}d.json`);
  writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  console.log("\nSaved:", outPath);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
