/**
 * List GA4 accounts/properties visible to the cached OAuth token.
 * Usage: node scripts/ga4-list-properties.mjs <oauth-client.json>
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { google } from "googleapis";

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOKEN_PATH = resolve(__dirname, ".cache/ga4-oauth-token.json");

function loadOAuthClient(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));
  return raw.installed || raw.web || raw;
}

async function main() {
  const oauthPath = process.argv[2];
  if (!oauthPath || !existsSync(TOKEN_PATH)) {
    console.error("Need oauth-client.json and an existing token at scripts/.cache/ga4-oauth-token.json");
    process.exit(1);
  }
  const cfg = loadOAuthClient(resolve(oauthPath));
  const oauth2 = new google.auth.OAuth2(cfg.client_id, cfg.client_secret);
  oauth2.setCredentials(JSON.parse(readFileSync(TOKEN_PATH, "utf8")));

  const admin = google.analyticsadmin({ version: "v1beta", auth: oauth2 });
  const res = await admin.accountSummaries.list({ pageSize: 200 });
  const summaries = res.data.accountSummaries || [];
  if (!summaries.length) {
    console.log("No GA accounts visible to this Google user.");
    return;
  }
  for (const a of summaries) {
    console.log(`ACCOUNT ${a.account} | ${a.displayName}`);
    for (const p of a.propertySummaries || []) {
      console.log(`  PROPERTY ${p.property} | ${p.displayName} | type=${p.propertyType || "?"}`);
    }
  }
}

main().catch((e) => {
  console.error(e?.response?.data || e);
  process.exit(1);
});
