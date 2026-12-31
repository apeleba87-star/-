import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const CACHE_DIR = resolve(process.cwd(), "scripts/.cache");
const TOKEN_PATH = resolve(CACHE_DIR, "growth-oauth-token.json");
const CLIENT_PATH = resolve(CACHE_DIR, "growth-oauth-client.json");
const LEGACY_GA_TOKEN_PATH = resolve(CACHE_DIR, "ga4-oauth-token.json");

export const GROWTH_GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
] as const;

type OAuthClient = {
  client_id: string;
  client_secret: string;
};

type TokenSet = {
  access_token?: string;
  refresh_token?: string;
  expiry_date?: number;
  scope?: string;
  token_type?: string;
};

export type GoogleGrowthAuth =
  | { ok: true; accessToken: string; source: "env" | "cache" }
  | { ok: false; reason: string };

function readJson<T>(path: string): T | null {
  try {
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return null;
  }
}

function loadClient(): OAuthClient | null {
  const envId = process.env.GOOGLE_GROWTH_CLIENT_ID?.trim();
  const envSecret = process.env.GOOGLE_GROWTH_CLIENT_SECRET?.trim();
  if (envId && envSecret) return { client_id: envId, client_secret: envSecret };

  if (process.env.NODE_ENV === "production") return null;

  const cached = readJson<Record<string, unknown>>(CLIENT_PATH);
  if (!cached) return null;
  const cfg = (cached.installed || cached.web || cached) as Record<string, unknown>;
  const clientId = typeof cfg.client_id === "string" ? cfg.client_id : "";
  const clientSecret = typeof cfg.client_secret === "string" ? cfg.client_secret : "";
  if (!clientId || !clientSecret) return null;
  return { client_id: clientId, client_secret: clientSecret };
}

function loadToken(): { token: TokenSet; source: "env" | "cache" } | null {
  const envRefresh = process.env.GOOGLE_GROWTH_REFRESH_TOKEN?.trim();
  if (envRefresh) {
    return { token: { refresh_token: envRefresh }, source: "env" };
  }
  if (process.env.NODE_ENV === "production") return null;

  const growth = readJson<TokenSet>(TOKEN_PATH);
  if (growth?.refresh_token) return { token: growth, source: "cache" };

  const legacy = readJson<TokenSet>(LEGACY_GA_TOKEN_PATH);
  if (legacy?.refresh_token) return { token: legacy, source: "cache" };
  return null;
}

function tokenHasScope(scope: string | undefined, needed: string): boolean {
  if (!scope) return true;
  return scope.split(/\s+/).includes(needed);
}

async function refreshAccessToken(client: OAuthClient, refreshToken: string): Promise<TokenSet> {
  const body = new URLSearchParams({
    client_id: client.client_id,
    client_secret: client.client_secret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const json = (await res.json()) as TokenSet & { error?: string; error_description?: string };
  if (!res.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || `token refresh failed (${res.status})`);
  }
  return json;
}

export async function getGoogleGrowthAccessToken(neededScope?: string): Promise<GoogleGrowthAuth> {
  const client = loadClient();
  const loaded = loadToken();
  if (!client || !loaded?.token.refresh_token) {
    return {
      ok: false,
      reason:
        "Google 읽기 권한이 아직 없습니다. 로컬에서 Search Console·GA 연결을 허용하거나, 서버에 읽기 전용 갱신 토큰을 넣어야 합니다.",
    };
  }

  if (neededScope && !tokenHasScope(loaded.token.scope, neededScope)) {
    return {
      ok: false,
      reason: "저장된 Google 권한에 Search Console 읽기가 없습니다. 연결을 다시 허용해야 합니다.",
    };
  }

  try {
    const refreshed = await refreshAccessToken(client, loaded.token.refresh_token);
    if (loaded.source === "cache" && process.env.NODE_ENV !== "production") {
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(
        TOKEN_PATH,
        JSON.stringify(
          {
            ...loaded.token,
            ...refreshed,
            refresh_token: refreshed.refresh_token || loaded.token.refresh_token,
          },
          null,
          2
        )
      );
    }
    return { ok: true, accessToken: refreshed.access_token!, source: loaded.source };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "Google 토큰을 갱신하지 못했습니다.",
    };
  }
}

export function getGa4PropertyId(): string {
  return (process.env.GA4_PROPERTY_ID || "530239262").replace(/^properties\//, "");
}

export function getPreferredGscSiteUrl(): string | null {
  const value = process.env.GSC_SITE_URL?.trim();
  return value || null;
}
