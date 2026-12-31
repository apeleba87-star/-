import type { Metadata } from "next";
import { DEMAND_REGION_REGISTRY } from "@/lib/demand/region-registry.generated";

const SITE_NAME = "클린아이덱스";

/** Google·네이버 색인 기준 호스트. apex는 www로 정규화 */
export const CANONICAL_ORIGIN = "https://www.cleanidex.co.kr";

function normalizeSiteUrl(raw: string): string {
  const trimmed = raw.replace(/\/$/, "");
  try {
    const u = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "cleanidex.co.kr") return CANONICAL_ORIGIN;
    return `${u.protocol}//${u.host}`.replace(/\/$/, "");
  } catch {
    return trimmed;
  }
}

/** 프로덕션 canonical·sitemap·OG URL. 미리보기는 Vercel URL 유지 */
export function getBaseUrl(): string {
  if (typeof process.env.NEXT_PUBLIC_SITE_URL === "string" && process.env.NEXT_PUBLIC_SITE_URL) {
    return normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  }
  if (process.env.VERCEL_ENV === "production") {
    return CANONICAL_ORIGIN;
  }
  if (typeof process.env.VERCEL_URL === "string" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return CANONICAL_ORIGIN;
}

/** layout fallback — 현장용 약품·장비 인덱스 */
export const defaultTitle = "클린아이덱스 — 현장용 세정 약품·장비 인덱스";

/** layout·JSON-LD 기본 설명 (한글 약 155자 이내 권장) */
export const defaultDescription =
  "청소 현장 실무자를 위한 오염별 세정 약품·장비 인덱스. 희석·pH·사용법과 실무 글·질문까지 연결합니다.";

/** 푸터·보조 문구 */
export const siteTagline = "현장용 세정 약품·장비 인덱스";

/** `/` — 입주레이더 */
export const radarHomeTitle = "입주레이더 — 이번 달 입주·이사 수요가 많은 지역";
export const radarHomeDescription =
  "국토부 아파트 거래와 이사·입주청소 검색 신호로 지역별 입주 수요를 비교합니다. 청소·이사 업체 영업 우선순위 참고용.";

/** `/cleanidex/about` — 현장 증빙 SaaS */
export const cleanidexAboutTitle = "현장 작업 증빙 — 청소·방역, 기록으로 증명";
export const cleanidexAboutDescription =
  "작업 전후 사진, 체크리스트, 고객 확인·전자서명을 한곳에 모읍니다. 분쟁 대비와 작업 완료 보고서까지.";

/** `/tenders` */
export const tenderListTitle = "청소·방역 입찰 공고";
export const tenderListDescription =
  "나라장터 청소·방역·소독 입찰 공고를 업종·지역별로 모아봅니다. 마감 임박·예산순 정렬을 지원합니다.";

/** `/tender-awards` */
export const tenderAwardListTitle = "청소·방역 낙찰 결과";
export const tenderAwardListDescription =
  "나라장터 청소·방역 관련 낙찰 결과와 낙찰률·경쟁 현황을 확인합니다. 입찰 전략 참고용.";

export function radarRegionTitle(regionLabel: string): string {
  return `${regionLabel} 입주·이사 수요`;
}

export function radarRegionDescription(regionLabel: string, cityLabel?: string): string {
  const place = cityLabel ? `${cityLabel} ${regionLabel}` : regionLabel;
  return `${place} 아파트 거래와 입주청소·이사 검색 신호로 이번 달 입주 수요를 확인합니다. 청소·이사 영업 참고 | 입주레이더`;
}

/** SEO 랜딩 — 「○○ 입주청소 수요」 */
export function radarRegionSeoTitle(placeLabel: string, targetYyyymm: string | null): string {
  if (targetYyyymm) {
    const [y, m] = targetYyyymm.split("-");
    return `${placeLabel} 입주청소 수요 — ${Number(y)}년 ${Number(m)}월 · 입주레이더`;
  }
  return `${placeLabel} 입주청소 수요 · 입주레이더`;
}

export function radarRegionSeoDescription(opts: {
  placeLabel: string;
  targetYyyymm: string | null;
  jeonseCount: number;
  jeonseMom: number;
  saleCount: number;
  moveInIndexMom: number;
  score: number;
  bandLabel: string;
}): string {
  const month =
    opts.targetYyyymm != null
      ? `${opts.targetYyyymm.split("-")[0]}년 ${Number(opts.targetYyyymm.split("-")[1])}월`
      : "이번 달";
  const jMom = opts.jeonseMom > 0 ? `+${opts.jeonseMom}` : String(opts.jeonseMom);
  const mIdx =
    opts.moveInIndexMom > 0 ? `+${opts.moveInIndexMom.toFixed(1)}` : opts.moveInIndexMom.toFixed(1);
  return `${opts.placeLabel} ${month} 입주 수요. 전월세 ${opts.jeonseCount}건(전월 ${jMom}%), 매매 ${opts.saleCount}건, 입주청소 검색 ${mIdx}%, 입주 예상 점수 ${Math.round(opts.score)}(${opts.bandLabel}). 청소·이사 업체 영업 참고 | 국토부 RTMS·검색 데이터`;
}

export function resolveDemandRegionForSeo(guSlug: string): { gu: string; cityLabel: string } | null {
  for (const city of DEMAND_REGION_REGISTRY) {
    const district = city.districts.find((d) => d.slug === guSlug);
    if (district) {
      return { gu: district.gu, cityLabel: city.label };
    }
  }
  return null;
}

/** layout title template이 `| 클린아이덱스`를 붙이므로 페이지 title에서는 접미사를 뺀다. */
export function stripSiteNameSuffix(title: string): string {
  const suffixes = [` | ${SITE_NAME}`, ` — ${SITE_NAME}`, ` - ${SITE_NAME}`];
  let next = title.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of suffixes) {
      if (next.endsWith(suffix)) {
        next = next.slice(0, -suffix.length).trim();
        changed = true;
      }
    }
  }
  return next || SITE_NAME;
}

function brandedTitle(pageTitle: string): string {
  return pageTitle.includes(SITE_NAME) ? pageTitle : `${pageTitle} | ${SITE_NAME}`;
}

/** 페이지별 title·description·canonical·OG·Twitter */
export function buildPageMetadata(opts: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const canonicalPath = opts.path.startsWith("/") ? opts.path : `/${opts.path}`;
  const url = `${getBaseUrl()}${canonicalPath}`;
  const pageTitle = stripSiteNameSuffix(opts.title);
  const shareTitle = brandedTitle(pageTitle);
  return {
    title: pageTitle,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: shareTitle,
      description: opts.description,
      url,
      siteName: SITE_NAME,
      locale: "ko_KR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: opts.description,
    },
  };
}

/** layout `keywords` — 페이지별 의도는 title·description·본문에서 구분 */
export const seoKeywords = [
  "클린아이덱스",
  "Cleanidex",
  "청소 방법",
  "사무실 정기청소",
  "상가 청소",
  "계단 청소",
  "입주청소",
  "입주청소 방법",
  "정기청소",
  "청소 약품",
  "청소용품",
  "청소 견적",
  "방역",
  "소독",
  "입찰",
  "나라장터",
  "청소 입찰",
  "견적",
];

export { SITE_NAME };
