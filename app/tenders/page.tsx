import { createClient } from "@/lib/supabase-server";
import type { TenderBidCardT } from "@/components/tender/TenderBidCard";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import TendersListWithFilters from "./TendersListWithFilters";
import { getActiveTendersIndustryListAd } from "@/lib/ads";
import { countOpenTenders, parseGugunParam } from "@/lib/tenders/user-focus";
import { buildPageMetadata, tenderListDescription, tenderListTitle } from "@/lib/seo";

export const revalidate = 60;

export const metadata = buildPageMetadata({
  title: tenderListTitle,
  description: tenderListDescription,
  path: "/tenders",
});

const SORT_OPTIONS = ["posted", "deadline", "amount-high", "amount-low"] as const;
const REGION_OPTIONS = [
  "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원",
  "충북", "충남", "전북", "전남", "경북", "경남", "제주",
];
const TENDERS_LIST_LIMIT = 20;
const TENDER_SELECT =
  "id, bid_ntce_no, bid_ntce_ord, bid_ntce_nm, ntce_instt_nm, bsns_dstr_nm, base_amt, bid_ntce_dt, bid_clse_dt, categories, primary_industry_code, region_sido_list, tender_industries(industry_code)";

type IndustryRow = { code: string; name: string };

type PageProps = {
  searchParams: Promise<{
    industry?: string;
    region?: string;
    gugun?: string;
    sort?: string;
    closed?: string;
  }>;
};

function mapTenders(rows: unknown[]): TenderBidCardT[] {
  return rows.map((t) => {
    const row = t as Record<string, unknown> & { tender_industries?: { industry_code: string }[] };
    const { tender_industries, ...rest } = row;
    return { ...rest, tender_industries: tender_industries ?? [] } as TenderBidCardT;
  });
}

async function loadIndustries(): Promise<IndustryRow[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("industries")
    .select("code, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("code", { ascending: true });
  return (data ?? []) as IndustryRow[];
}

const listIndustriesCached = unstable_cache(loadIndustries, ["tender-industries"], {
  revalidate: 3600,
  tags: ["tender-industries"],
});

async function loadTenderRows(opts: {
  industryCodes: string[];
  region: string | null;
  gugun: string | null;
  sort: (typeof SORT_OPTIONS)[number];
  closedOnly: boolean;
}): Promise<TenderBidCardT[]> {
  const supabase = createClient();
  let tenderIds: string[] | null = null;
  if (opts.industryCodes.length > 0) {
    const { data: idRows } = await supabase
      .from("tender_industries")
      .select("tender_id")
      .in("industry_code", opts.industryCodes);
    tenderIds = [...new Set((idRows ?? []).map((r) => r.tender_id))];
    if (tenderIds.length === 0) return [];
  }

  const nowIso = new Date().toISOString();
  let q = supabase.from("tenders").select(TENDER_SELECT);
  if (tenderIds != null && tenderIds.length > 0) q = q.in("id", tenderIds);
  if (opts.region) {
    q = q.contains("region_sido_list", [opts.region]);
    if (opts.gugun) q = q.ilike("bsns_dstr_nm", `%${opts.gugun}%`);
  }
  q = opts.closedOnly ? q.lt("bid_clse_dt", nowIso) : q.gte("bid_clse_dt", nowIso);
  const orderKey =
    opts.sort === "posted" ? "bid_ntce_dt" : opts.sort === "deadline" ? "bid_clse_dt" : "base_amt";
  const orderAsc = opts.sort === "amount-low";
  const { data } = await q
    .order(orderKey, { ascending: orderAsc, nullsFirst: false })
    .limit(TENDERS_LIST_LIMIT);
  return mapTenders(Array.isArray(data) ? data : []);
}

async function loadDefaultOpenTenders(): Promise<TenderBidCardT[]> {
  return loadTenderRows({
    industryCodes: [],
    region: null,
    gugun: null,
    sort: "posted",
    closedOnly: false,
  });
}

const listDefaultOpenTendersCached = unstable_cache(
  loadDefaultOpenTenders,
  ["tenders-open-default"],
  { revalidate: 60, tags: ["tenders-list"] },
);

async function loadTotalOpenCount(): Promise<number> {
  try {
    return await countOpenTenders(createClient(), {});
  } catch {
    return 0;
  }
}

const countOpenTendersCached = unstable_cache(loadTotalOpenCount, ["tenders-open-count"], {
  revalidate: 60,
  tags: ["tenders-list"],
});

export default async function TendersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const industryCodes = (params.industry ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const region = params.region?.trim() && REGION_OPTIONS.includes(params.region as (typeof REGION_OPTIONS)[number])
    ? params.region
    : null;
  const gugun = parseGugunParam(region, params.gugun?.trim() ?? null);
  const sort = SORT_OPTIONS.includes((params.sort ?? "posted") as (typeof SORT_OPTIONS)[number])
    ? (params.sort as (typeof SORT_OPTIONS)[number])
    : "posted";
  const closedOnly = params.closed === "1";
  const isDefaultList =
    industryCodes.length === 0 && !region && !gugun && sort === "posted" && !closedOnly;

  const [industries, tenders, industryListAd, totalOpenCount] = await Promise.all([
    listIndustriesCached(),
    isDefaultList
      ? listDefaultOpenTendersCached()
      : loadTenderRows({ industryCodes, region, gugun, sort, closedOnly }),
    getActiveTendersIndustryListAd(),
    countOpenTendersCached(),
  ]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/30">
      <div className="page-shell py-10 lg:py-12">
        <header className="mb-8">
          <h1 className="mb-2 text-3xl font-bold text-slate-900">입찰 공고 목록</h1>
          <p className="text-slate-600">
            업종명으로 선택하면 업종 코드 기준으로 수집된 공고가 필터됩니다. 시·도와 시·군·구·정렬로 더 좁혀보세요.
          </p>
        </header>

        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          }
        >
          <TendersListWithFilters
            tenders={tenders}
            industries={industries}
            initialIndustryCodes={industryCodes}
            initialRegion={region ?? "전체 지역"}
            initialGugun={gugun ?? ""}
            initialSort={sort}
            initialClosedOnly={closedOnly}
            industryListAd={industryListAd}
            isLoggedIn={false}
            savedFocus={null}
            totalOpenCount={totalOpenCount}
            myFocusOpenCount={null}
          />
        </Suspense>
      </div>
    </div>
  );
}
