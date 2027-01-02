import { unstable_cache } from "next/cache";
import { createServiceSupabase } from "@/lib/supabase-server";
import { listMergedProducts, PRODUCT_CATALOG_CACHE_TAG } from "@/lib/knowledge-hub/product-catalog";
import { applySalesToProduct, getProductSalesMap } from "@/lib/knowledge-hub/product-sales";
import { resolveProductPurchase } from "@/lib/knowledge-hub/product-buy-path";
import { loadCurrentProductPriceSnapshots } from "@/lib/knowledge-hub/product-prices";
import { isCoupangPartnersUrl } from "@/lib/affiliate/coupang-disclosure";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";
import { fetchCoupangProductsForConfig, isCoupangPartnersConfigured } from "@/lib/coupang-partners/client";
import { COMPARE_IMAGES, makerImage, pickCoupangMatch } from "./images";
import { pickComparePrice, type ComparePrice } from "./cost";
import { COMPARISONS, COMPARE_PRODUCTS, USAGE_QA, type CompareProduct, type Comparison } from "./data";

/** 공개 가격 표시 스위치. 기본은 꺼짐. */
export const comparePricesEnabled = () => process.env.COMPARE_PRICES_PUBLIC === "1";

export type ProductSource = { title: string; url: string };
type Facts = { manufacturer: string | null; registrationNo: string | null; sources: ProductSource[] };

export type CompareItem = CompareProduct & {
  id: string;
  name: string;
  imageUrl: string | null;
  imageCredit: string | null;
  /** 쿠팡 사진과 함께 쓰는 파트너스 링크 (등록된 구매 링크가 없을 때) */
  coupangUrl: string | null;
  canBuy: boolean;
  coupang: boolean;
  price: ComparePrice | null;
} & Facts;

export type LoadedComparison = Comparison & { items: CompareItem[] };

export function isComparable(p: KnowledgeProduct | undefined): p is KnowledgeProduct {
  return !!p && (p.status ?? "active") === "active" && p.confidence !== "low";
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** 승인된 인입 기록에서 공개해도 되는 값만 꺼낸다. */
async function loadFacts(): Promise<Record<string, Facts>> {
  const ids = [...new Set([...Object.keys(COMPARE_PRODUCTS), ...Object.keys(USAGE_QA)])];
  const { data, error } = await createServiceSupabase()
    .from("cleaning_product_intake")
    .select("id,sources,extra")
    .eq("intake_status", "approved")
    .in("id", ids);
  if (error) throw new Error(error.message);
  const out: Record<string, Facts> = {};
  for (const row of data ?? []) {
    const extra = (row.extra ?? {}) as Record<string, unknown>;
    const sources = (Array.isArray(row.sources) ? row.sources : []) as { title?: string; url?: string; type?: string }[];
    out[row.id] = {
      manufacturer: str(extra.manufacturer),
      registrationNo: str(extra.registration_no),
      sources: sources
        .filter((s) => s.title && /^https?:\/\//.test(s.url ?? "") && ["catalog", "SDS", "TDS"].includes(s.type ?? ""))
        .slice(0, 2)
        .map((s) => ({ title: s.title!, url: s.url! })),
    };
  }
  return out;
}

function getFacts(): Promise<Record<string, Facts>> {
  return unstable_cache(loadFacts, ["compare-facts-v1"], { revalidate: 3600, tags: [PRODUCT_CATALOG_CACHE_TAG] })().catch(
    () => ({})
  );
}

/** 비교 대상이 모두 공개 상태인 페이지만 */
export function availableComparisons(products: KnowledgeProduct[]): Comparison[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return COMPARISONS.filter((c) => c.ids.every((id) => isComparable(byId.get(id))));
}

export async function listCompareImages(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const p of await listMergedProducts()) {
    if (!(p.id in COMPARE_PRODUCTS)) continue;
    const src = p.imageUrl || makerImage(p.id);
    if (src) out[p.id] = src;
  }
  return out;
}

/** 쿠팡 검색 API는 호출 한도가 낮아 하루 동안 저장한다. */
async function coupangMatch(id: string) {
  const rule = COMPARE_IMAGES[id];
  if (!rule || !isCoupangPartnersConfigured()) return null;
  return unstable_cache(
    async () => {
      // 실패도 저장해 한도 초과 때 계속 호출하지 않는다
      const list = await fetchCoupangProductsForConfig({ source: { type: "search", keyword: rule.keyword }, limit: 5 }, "compare").catch(() => []);
      const hit = pickCoupangMatch(id, list);
      return hit ? { image: hit.productImage, url: hit.productUrl } : null;
    },
    ["compare-coupang-v1", id],
    { revalidate: 86400 }
  )().catch(() => null);
}

/** 관리자 사진 → 쿠팡(쿠팡 링크가 있거나 제조사 사진이 없을 때) → 제조사 사진 */
async function resolveImage(p: KnowledgeProduct, coupang: boolean, canBuy: boolean) {
  if (p.imageUrl) return { imageUrl: p.imageUrl, imageCredit: null, coupangUrl: null };
  const maker = makerImage(p.id);
  const hit = coupang || (!maker && !canBuy) ? await coupangMatch(p.id) : null;
  if (hit) return { imageUrl: hit.image, imageCredit: "쿠팡", coupangUrl: coupang ? null : hit.url };
  return { imageUrl: maker, imageCredit: maker ? COMPARE_IMAGES[p.id].maker! : null, coupangUrl: null };
}

export async function listComparisons(): Promise<Comparison[]> {
  return availableComparisons(await listMergedProducts());
}

export async function loadComparison(slug: string): Promise<LoadedComparison | null> {
  const c = COMPARISONS.find((x) => x.slug === slug);
  if (!c) return null;
  const [products, sales, facts, prices] = await Promise.all([
    listMergedProducts(),
    getProductSalesMap(),
    getFacts(),
    comparePricesEnabled() ? loadCurrentProductPriceSnapshots().then((r) => r.rows) : Promise.resolve([]),
  ]);
  const byId = new Map(products.map((p) => [p.id, p]));
  if (!c.ids.every((id) => isComparable(byId.get(id)))) return null;
  const items = await Promise.all(c.ids.map(async (id): Promise<CompareItem> => {
    const p = applySalesToProduct(byId.get(id)!, sales);
    const canBuy = !!resolveProductPurchase(p);
    const coupang = isCoupangPartnersUrl(p.salesUrl);
    const image = await resolveImage(p, coupang, canBuy);
    return {
      ...COMPARE_PRODUCTS[id],
      id,
      name: p.name,
      ...image,
      canBuy,
      coupang: coupang || !!image.coupangUrl,
      price: pickComparePrice(prices, id),
      ...(facts[id] ?? { manufacturer: null, registrationNo: null, sources: [] }),
    };
  }));
  return { ...c, items };
}

export async function loadProductCompareInfo(product: KnowledgeProduct, products: KnowledgeProduct[]) {
  if (!isComparable(product) || !(product.id in USAGE_QA || product.id in COMPARE_PRODUCTS)) return null;
  const qa = USAGE_QA[product.id] ?? [];
  const comparisons = availableComparisons(products).filter((c) => c.ids.includes(product.id));
  if (!qa.length && !comparisons.length) return null;
  const facts = (await getFacts())[product.id];
  return { qa, comparisons, sources: facts?.sources ?? [] };
}
