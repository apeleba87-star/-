/**
 * One-shot GA4 report via personal Google OAuth (not service account).
 *
 * Usage:
 *   node scripts/ga4-oauth-report.mjs <oauth-client.json> <GA4_PROPERTY_ID>
 *
 * oauth-client.json = Desktop OAuth client downloaded from GCP Credentials.
 * GA4_PROPERTY_ID   = numeric property id (Admin → Property settings).
 */
import http from "node:http";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { google } from "googleapis";
import { BetaAnalyticsDataClient } from "@google-analytics/data";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOKEN_PATH = resolve(__dirname, ".cache/ga4-oauth-token.json");
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
];

function loadOAuthClient(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const cfg = raw.installed || raw.web || raw;
  if (!cfg.client_id || !cfg.client_secret) {
    throw new Error("OAuth JSON needs client_id and client_secret (Desktop app type).");
  }
  return cfg;
}

async function getAuth(cfg) {
  const redirectUri = "http://127.0.0.1:53682/oauth2callback";
  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret, redirectUri);

  if (existsSync(TOKEN_PATH)) {
    oauth2.setCredentials(JSON.parse(readFileSync(TOKEN_PATH, "utf8")));
    try {
      const { credentials } = await oauth2.refreshAccessToken();
      oauth2.setCredentials(credentials);
      writeFileSync(TOKEN_PATH, JSON.stringify(credentials, null, 2));
      return oauth2;
    } catch {
      // fall through to browser login
    }
  }

  const authUrl = oauth2.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
  });

  const code = await new Promise((resolvePromise, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, redirectUri);
        if (url.pathname !== "/oauth2callback") {
          res.writeHead(404);
          res.end();
          return;
        }
        const err = url.searchParams.get("error");
        if (err) throw new Error(err);
        const c = url.searchParams.get("code");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>OK — 이 창을 닫아도 됩니다.</h2>");
        server.close();
        resolvePromise(c);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
        server.close();
        reject(e);
      }
    });
    server.listen(53682, "127.0.0.1", () => {
      console.log("브라우저에서 Google 로그인 하세요:\n", authUrl, "\n");
      import("node:child_process").then(({ exec }) => {
        const cmd =
          process.platform === "win32"
            ? `start "" "${authUrl}"`
            : process.platform === "darwin"
              ? `open "${authUrl}"`
              : `xdg-open "${authUrl}"`;
        exec(cmd);
      });
    });
  });

  const { tokens } = await oauth2.getToken(code);
  oauth2.setCredentials(tokens);
  mkdirSync(dirname(TOKEN_PATH), { recursive: true });
  writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
  return oauth2;
}

async function runReport(auth, propertyId) {
  const client = new BetaAnalyticsDataClient({ authClient: auth });
  const property = `properties/${propertyId}`;

  const [landings] = await client.runReport({
    property,
    dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
    dimensions: [{ name: "landingPagePlusQueryString" }],
    metrics: [
      { name: "sessions" },
      { name: "engagedSessions" },
      { name: "bounceRate" },
      { name: "averageSessionDuration" },
    ],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 25,
  });

  const [pages] = await client.runReport({
    property,
    dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
    dimensions: [{ name: "pagePath" }],
    metrics: [
      { name: "screenPageViews" },
      { name: "sessions" },
      { name: "engagementRate" },
    ],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: 25,
  });

  const [users] = await client.runReport({
    property,
    dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
    dimensions: [{ name: "newVsReturning" }],
    metrics: [{ name: "activeUsers" }, { name: "sessions" }],
  });

  const [channels] = await client.runReport({
    property,
    dateRanges: [{ startDate: "28daysAgo", endDate: "yesterday" }],
    dimensions: [{ name: "sessionDefaultChannelGroup" }],
    metrics: [{ name: "sessions" }, { name: "engagedSessions" }],
    orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
    limit: 15,
  });

  function rows(report) {
    return (report.rows || []).map((r) => ({
      dims: (r.dimensionValues || []).map((d) => d.value),
      mets: (r.metricValues || []).map((m) => m.value),
    }));
  }

  return {
    propertyId,
    range: "28daysAgo → yesterday",
    newVsReturning: rows(users),
    channels: rows(channels),
    topLandings: rows(landings),
    topPages: rows(pages),
  };
}

async function main() {
  const [, , oauthPath, propertyId] = process.argv;
  if (!oauthPath || !propertyId) {
    console.error(
      "Usage: node scripts/ga4-oauth-report.mjs <oauth-client.json> <GA4_PROPERTY_ID>"
    );
    process.exit(1);
  }
  const cfg = loadOAuthClient(resolve(oauthPath));
  const auth = await getAuth(cfg);
  const report = await runReport(auth, String(propertyId).replace(/^properties\//, ""));
  const out = resolve(__dirname, ".cache/ga4-report-28d.json");
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log("\nSaved:", out);
}

main().catch((e) => {
  console.error(e?.response?.data || e);
  process.exit(1);
});
