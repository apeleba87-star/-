import "server-only";
import { loadProductSalesClickStats } from "@/lib/knowledge-hub/product-sales-clicks";
import {
  getGa4PropertyId,
  getGoogleGrowthAccessToken,
  getPreferredGscSiteUrl,
} from "@/lib/analytics/google-growth-auth";

export type GrowthLandingRow = {
  path: string;
  segment: string;
  sessions: number;
  engagedSessions: number;
  bounceRate: number;
  pagesPerSession: number;
};

export type GrowthQueryPageRow = {
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GrowthFixCandidate = {
  path: string;
  segment: string;
  sessions: number;
  pagesPerSession: number;
  reason: string;
};

export type GrowthScoreboard = {
  generatedAt: string;
  gaRange: { from: string; to: string };
  gscRange: { from: string; to: string };
  google: {
    gaConnected: boolean;
    gscConnected: boolean;
    gaError: string | null;
    gscError: string | null;
    gscSiteUrl: string | null;
  };
  users: {
    newUsers: number;
    returningUsers: number;
    returningShare: number;
  };
  sources: { source: string; medium: string; sessions: number }[];
  landings: GrowthLandingRow[];
  landingBySegment: {
    segment: string;
    sessions: number;
    pagesPerSession: number;
    bounceRate: number;
  }[];
  buyClicks: { total: number; topProducts: { productId: string; clicks: number }[] };
  search: {
    queries: { query: string; clicks: number; impressions: number; ctr: number; position: number }[];
    pages: { page: string; clicks: number; impressions: number; ctr: number; position: number }[];
    queryPages: GrowthQueryPageRow[];
  };
  fixCandidates: GrowthFixCandidate[];
  naverNote: string;
};

type GaRow = { dims: string[]; mets: number[] };

function ymd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function kstToday(): Date {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function segmentOf(path: string): string {
  if (!path || path === "(not set)") return "other";
  const clean = path.split("?")[0] || path;
  if (clean === "/") return "home";
  const match = clean.match(/^\/([^/?#]+)/);
  return match ? match[1] : "other";
}

async function googleJson<T>(accessToken: string, url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const json = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(json.error?.message || `Google API ${res.status}`);
  }
  return json;
}

function gaRows(report: {
  rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
}): GaRow[] {
  return (report.rows || []).map((row) => ({
    dims: (row.dimensionValues || []).map((d) => d.value || ""),
    mets: (row.metricValues || []).map((m) => Number(m.value || 0)),
  }));
}

async function runGaReport(
  accessToken: string,
  propertyId: string,
  body: Record<string, unknown>
): Promise<GaRow[]> {
  const report = await googleJson<{
    rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
  }>(accessToken, `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return gaRows(report);
}

async function listGscSites(accessToken: string): Promise<{ siteUrl: string; permissionLevel: string }[]> {
  const json = await googleJson<{ siteEntry?: { siteUrl?: string; permissionLevel?: string }[] }>(
    accessToken,
    "https://www.googleapis.com/webmasters/v3/sites"
  );
  return (json.siteEntry || [])
    .filter((site) => site.siteUrl && site.permissionLevel !== "siteUnverifiedUser")
    .map((site) => ({
      siteUrl: site.siteUrl!,
      permissionLevel: site.permissionLevel || "",
    }));
}

function pickGscSite(sites: { siteUrl: string }[]): string | null {
  const preferred = getPreferredGscSiteUrl();
  if (preferred && sites.some((site) => site.siteUrl === preferred)) return preferred;
  const ranked = sites
    .map((site) => site.siteUrl)
    .filter((url) => url.includes("cleanidex.co.kr"))
    .sort((a, b) => {
      const score = (url: string) =>
        url === "sc-domain:cleanidex.co.kr" ? 0 : url.includes("www.cleanidex.co.kr") ? 1 : 2;
      return score(a) - score(b);
    });
  return ranked[0] || sites[0]?.siteUrl || null;
}

async function queryGsc(
  accessToken: string,
  siteUrl: string,
  body: Record<string, unknown>
): Promise<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }[]> {
  const json = await googleJson<{
    rows?: { keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }[];
  }>(
    accessToken,
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    { method: "POST", body: JSON.stringify(body) }
  );
  return json.rows || [];
}

function buildFixCandidates(landings: GrowthLandingRow[]): GrowthFixCandidate[] {
  return landings
    .filter((row) => {
      if (row.sessions < 8) return false;
      if (row.segment === "blog" || row.segment === "solutions") return row.pagesPerSession < 1.8;
      if (row.segment === "home") return row.bounceRate >= 0.5;
      return false;
    })
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 10)
    .map((row) => ({
      path: row.path,
      segment: row.segment,
      sessions: row.sessions,
      pagesPerSession: row.pagesPerSession,
      reason:
        row.segment === "home"
          ? "홈 반송이 높습니다."
          : "유입은 있는데 다음 페이지로 잘 이어지지 않습니다.",
    }));
}

export async function loadGrowthScoreboard(days = 28): Promise<GrowthScoreboard> {
  const today = kstToday();
  const gaTo = ymd(addUtcDays(today, -1));
  const gaFrom = ymd(addUtcDays(today, -days));
  const gscTo = ymd(addUtcDays(today, -3));
  const gscFrom = ymd(addUtcDays(today, -(days + 2)));

  const clicks = await loadProductSalesClickStats({ from: gaFrom, to: gaTo });
  const board: GrowthScoreboard = {
    generatedAt: new Date().toISOString(),
    gaRange: { from: gaFrom, to: gaTo },
    gscRange: { from: gscFrom, to: gscTo },
    google: {
      gaConnected: false,
      gscConnected: false,
      gaError: null,
      gscError: null,
      gscSiteUrl: null,
    },
    users: { newUsers: 0, returningUsers: 0, returningShare: 0 },
    sources: [],
    landings: [],
    landingBySegment: [],
    buyClicks: {
      total: clicks.total,
      topProducts: clicks.byProduct.slice(0, 10).map((row) => ({
        productId: row.product_id,
        clicks: row.clicks,
      })),
    },
    search: { queries: [], pages: [], queryPages: [] },
    fixCandidates: [],
    naverNote:
      "네이버 애널리틱스와 서치어드바이저는 공개 조회 API가 없어 이 표에 자동으로 붙지 않습니다. 주간 확인은 각 화면에서 합니다.",
  };

  const gaAuth = await getGoogleGrowthAccessToken(
    "https://www.googleapis.com/auth/analytics.readonly"
  );
  if (!gaAuth.ok) {
    board.google.gaError = gaAuth.reason;
  } else {
    try {
      const propertyId = getGa4PropertyId();
      const dateRanges = [{ startDate: gaFrom, endDate: gaTo }];
      const [users, sources, landings] = await Promise.all([
        runGaReport(gaAuth.accessToken, propertyId, {
          dateRanges,
          dimensions: [{ name: "newVsReturning" }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }],
        }),
        runGaReport(gaAuth.accessToken, propertyId, {
          dateRanges,
          dimensions: [{ name: "sessionSource" }, { name: "sessionMedium" }],
          metrics: [{ name: "sessions" }],
          orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
          limit: 12,
        }),
        runGaReport(gaAuth.accessToken, propertyId, {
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

      for (const row of users) {
        const label = row.dims[0];
        if (label === "new") board.users.newUsers = row.mets[0];
        if (label === "returning") board.users.returningUsers = row.mets[0];
      }
      const userTotal = board.users.newUsers + board.users.returningUsers;
      board.users.returningShare = userTotal ? board.users.returningUsers / userTotal : 0;
      board.sources = sources.map((row) => ({
        source: row.dims[0] || "(direct)",
        medium: row.dims[1] || "(none)",
        sessions: row.mets[0],
      }));
      board.landings = landings.map((row) => ({
        path: row.dims[0] || "/",
        segment: segmentOf(row.dims[0] || "/"),
        sessions: row.mets[0],
        engagedSessions: row.mets[1],
        bounceRate: row.mets[2],
        pagesPerSession: row.mets[3],
      }));

      const bySeg = new Map<string, { sessions: number; pps: number; bounce: number }>();
      for (const row of board.landings) {
        const cur = bySeg.get(row.segment) || { sessions: 0, pps: 0, bounce: 0 };
        cur.sessions += row.sessions;
        cur.pps += row.pagesPerSession * row.sessions;
        cur.bounce += row.bounceRate * row.sessions;
        bySeg.set(row.segment, cur);
      }
      board.landingBySegment = [...bySeg.entries()]
        .map(([segment, value]) => ({
          segment,
          sessions: value.sessions,
          pagesPerSession: value.sessions ? value.pps / value.sessions : 0,
          bounceRate: value.sessions ? value.bounce / value.sessions : 0,
        }))
        .sort((a, b) => b.sessions - a.sessions);
      board.fixCandidates = buildFixCandidates(board.landings);
      board.google.gaConnected = true;
    } catch (error) {
      board.google.gaError = error instanceof Error ? error.message : "GA4 조회에 실패했습니다.";
    }
  }

  const gscAuth = await getGoogleGrowthAccessToken(
    "https://www.googleapis.com/auth/webmasters.readonly"
  );
  if (!gscAuth.ok) {
    board.google.gscError = gscAuth.reason;
    return board;
  }

  try {
    const sites = await listGscSites(gscAuth.accessToken);
    const siteUrl = pickGscSite(sites);
    if (!siteUrl) {
      board.google.gscError = "Search Console에서 읽을 수 있는 클린아이덱스 속성이 없습니다.";
      return board;
    }
    board.google.gscSiteUrl = siteUrl;
    const common = {
      startDate: gscFrom,
      endDate: gscTo,
      dataState: "final",
      rowLimit: 25,
    };
    const [queries, pages, queryPages] = await Promise.all([
      queryGsc(gscAuth.accessToken, siteUrl, { ...common, dimensions: ["query"] }),
      queryGsc(gscAuth.accessToken, siteUrl, { ...common, dimensions: ["page"] }),
      queryGsc(gscAuth.accessToken, siteUrl, {
        ...common,
        dimensions: ["query", "page"],
        rowLimit: 40,
      }),
    ]);
    board.search.queries = queries.map((row) => ({
      query: row.keys?.[0] || "",
      clicks: row.clicks || 0,
      impressions: row.impressions || 0,
      ctr: row.ctr || 0,
      position: row.position || 0,
    }));
    board.search.pages = pages.map((row) => ({
      page: row.keys?.[0] || "",
      clicks: row.clicks || 0,
      impressions: row.impressions || 0,
      ctr: row.ctr || 0,
      position: row.position || 0,
    }));
    board.search.queryPages = queryPages.map((row) => ({
      query: row.keys?.[0] || "",
      page: row.keys?.[1] || "",
      clicks: row.clicks || 0,
      impressions: row.impressions || 0,
      ctr: row.ctr || 0,
      position: row.position || 0,
    }));
    board.google.gscConnected = true;
  } catch (error) {
    board.google.gscError =
      error instanceof Error ? error.message : "Search Console 조회에 실패했습니다.";
  }

  return board;
}
