/**
 * Connect Google Analytics + Search Console with a local OAuth consent.
 *
 * Usage:
 *   node scripts/growth-google-connect.mjs <oauth-client.json>
 *
 * Saves a refresh token under scripts/.cache (gitignored). Does not print secrets.
 */
import http from "node:http";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = resolve(__dirname, ".cache");
const TOKEN_PATH = resolve(CACHE_DIR, "growth-oauth-token.json");
const CLIENT_PATH = resolve(CACHE_DIR, "growth-oauth-client.json");
const REDIRECT_URI = "http://127.0.0.1:53682/oauth2callback";
const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
];

function loadOAuthClient(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  const cfg = raw.installed || raw.web || raw;
  if (!cfg.client_id || !cfg.client_secret) {
    throw new Error("OAuth JSON needs client_id and client_secret.");
  }
  return { raw, cfg };
}

async function exchangeCode(cfg, code) {
  const body = new URLSearchParams({
    code,
    client_id: cfg.client_id,
    client_secret: cfg.client_secret,
    redirect_uri: REDIRECT_URI,
    grant_type: "authorization_code",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || `token exchange failed (${res.status})`);
  }
  return json;
}

async function waitForCode(authUrl) {
  return new Promise((resolvePromise, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, REDIRECT_URI);
        if (url.pathname !== "/oauth2callback") {
          res.writeHead(404);
          res.end();
          return;
        }
        const err = url.searchParams.get("error");
        if (err) throw new Error(err);
        const code = url.searchParams.get("code");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>연결됐습니다. 이 창을 닫아도 됩니다.</h2>");
        server.close();
        resolvePromise(code);
      } catch (error) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(String(error));
        server.close();
        reject(error);
      }
    });
    server.listen(53682, "127.0.0.1", () => {
      console.log("브라우저에서 Google 계정으로 허용하세요.");
      console.log(authUrl);
      const cmd =
        process.platform === "win32"
          ? `start "" "${authUrl}"`
          : process.platform === "darwin"
            ? `open "${authUrl}"`
            : `xdg-open "${authUrl}"`;
      exec(cmd);
    });
  });
}

async function probe(accessToken) {
  const ga = await fetch("https://analyticsadmin.googleapis.com/v1beta/accountSummaries", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const gsc = await fetch("https://www.googleapis.com/webmasters/v3/sites", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const gaJson = await ga.json();
  const gscJson = await gsc.json();
  return {
    gaOk: ga.ok,
    gaError: ga.ok ? null : gaJson.error?.message || `GA ${ga.status}`,
    gscOk: gsc.ok,
    gscError: gsc.ok ? null : gscJson.error?.message || `Search Console ${gsc.status}`,
    sites: (gscJson.siteEntry || []).map((site) => ({
      siteUrl: site.siteUrl,
      permissionLevel: site.permissionLevel,
    })),
  };
}

async function main() {
  const oauthPath = process.argv[2];
  if (!oauthPath) {
    console.error("Usage: node scripts/growth-google-connect.mjs <oauth-client.json>");
    process.exit(1);
  }
  const resolved = resolve(oauthPath);
  if (!existsSync(resolved)) throw new Error("OAuth client file not found.");
  const { cfg } = loadOAuthClient(resolved);

  mkdirSync(CACHE_DIR, { recursive: true });
  copyFileSync(resolved, CLIENT_PATH);

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", cfg.client_id);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("scope", SCOPES.join(" "));

  const code = await waitForCode(authUrl.toString());
  const tokens = await exchangeCode(cfg, code);
  writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));

  const result = await probe(tokens.access_token);
  console.log(
    JSON.stringify(
      {
        connected: true,
        gaOk: result.gaOk,
        gaError: result.gaError,
        gscOk: result.gscOk,
        gscError: result.gscError,
        sites: result.sites,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
