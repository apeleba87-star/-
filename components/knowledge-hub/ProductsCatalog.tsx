"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import ProductPhBadge from "@/components/knowledge-hub/ProductPhBadge";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";
import { brandLabelKo, productNameLabelKo } from "@/lib/knowledge-hub/brand-labels";
import { dilutionSortKey } from "@/lib/knowledge-hub/dilution-label";
import { parseProductPh } from "@/lib/knowledge-hub/ph-scale";

const TOP_BRAND_COUNT = 6;

type SortKey = "ph" | "name" | "dilution";

export type ProductCardData = Pick<
  KnowledgeProduct,
  | "id"
  | "name"
  | "brand"
  | "status"
  | "standardDilution"
  | "phApprox"
  | "contaminantsRaw"
  | "mainUse"
  | "compatibleMaterialIds"
  | "contaminantIds"
  | "aliases"
>;

type FilterOption = { id: string; name: string };

type Props = {
  products: ProductCardData[];
  materials: FilterOption[];
  contaminants: FilterOption[];
  /** 서버에서 listProductsForMaterial 로 미리 계산 — 클라이언트에 지식 DB 미포함 */
  productIdsByMaterial: Record<string, string[]>;
};

function filterByProblem(
  products: ProductCardData[],
  materialId: string,
  contaminantId: string,
  productIdsByMaterial: Record<string, string[]>,
  brand: string,
): ProductCardData[] {
  const allowed = materialId ? new Set(productIdsByMaterial[materialId] ?? []) : null;
  const brandKey = brand.trim();
  return products.filter((p) => {
    if (brandKey && p.brand.trim() !== brandKey) return false;
    if (allowed && !allowed.has(p.id)) return false;
    if (contaminantId && !(p.contaminantIds ?? []).includes(contaminantId)) return false;
    return true;
  });
}

function listBrands(products: ProductCardData[]): { name: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of products) {
    const name = p.brand.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, label: brandLabelKo(name), count }))
    .sort(
      (a, b) =>
        b.count - a.count || a.label.localeCompare(b.label, "ko"),
    );
}

function useChips(p: ProductCardData): string[] {
  const raw = p.contaminantsRaw?.length ? p.contaminantsRaw : p.mainUse;
  return raw
    .map((s) => s.trim())
    .filter((t) => {
      if (!t) return false;
      if (/^\(※|^※/.test(t)) return false;
      if (t.length > 18) return false;
      return true;
    })
    .slice(0, 3);
}

function matchesQuery(p: ProductCardData, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/\s+/g, "");
  const hay = [
    p.name,
    productNameLabelKo(p.name),
    p.brand,
    brandLabelKo(p.brand),
    ...(p.aliases ?? []),
    ...(p.contaminantsRaw ?? []),
    ...p.mainUse,
  ]
    .join(" ")
    .toLowerCase()
    .replace(/\s+/g, "");
  return hay.includes(needle);
}

function brandThumb(brand: string): string {
  const t = brandLabelKo(brand).trim();
  if (!t) return "품";
  return t.slice(0, 2);
}

function ProductRow({
  p,
  dimmed,
  highlight,
}: {
  p: ProductCardData;
  dimmed?: boolean;
  highlight?: boolean;
}) {
  const chips = useChips(p);
  const brandKo = brandLabelKo(p.brand);
  const nameKo = productNameLabelKo(p.name);
  const hint =
    chips.join(" · ") ||
    (p.standardDilution ? `희석 ${p.standardDilution}` : brandKo);

  return (
    <Link
      href={`/products/${p.id}`}
      data-product-id={p.id}
      className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] ${
        highlight ? "bg-[#e8f3ff]" : ""
      } ${dimmed ? "opacity-35" : ""}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#e8f3ff] text-[12px] font-bold text-[#3182f6]">
        {brandThumb(p.brand)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold text-[#8b95a1]">{brandKo}</span>
            <span className="mt-0.5 block break-keep text-[16px] font-bold tracking-tight text-[#191f28]">
              {nameKo}
            </span>
          </span>
          <ProductPhBadge phApprox={p.phApprox} size="sm" className="mt-0.5 shrink-0" />
        </span>
        <span className="mt-0.5 block text-[13px] text-[#8b95a1] line-clamp-1">{hint}</span>
        {p.status === "draft" ? (
          <span className="mt-1 inline-flex rounded-md bg-[#fff4e8] px-1.5 py-0.5 text-[11px] font-bold text-[#e67e22]">
            사례만
          </span>
        ) : null}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
    </Link>
  );
}

/**
 * 첫 화면 목록을 유지한 채 검색한다.
 * 카드를 지우지 않고, 일치 항목을 위로·강조하고 나머지는 흐리게만 한다.
 */
function compareProducts(a: ProductCardData, b: ProductCardData, sort: SortKey): number {
  const ad = a.status === "draft" ? 1 : 0;
  const bd = b.status === "draft" ? 1 : 0;
  if (ad !== bd) return ad - bd;

  if (sort === "ph") {
    const pa = parseProductPh(a.phApprox)?.value ?? Number.POSITIVE_INFINITY;
    const pb = parseProductPh(b.phApprox)?.value ?? Number.POSITIVE_INFINITY;
    if (pa !== pb) return pa - pb;
  } else if (sort === "dilution") {
    const da = dilutionSortKey(a.standardDilution);
    const db = dilutionSortKey(b.standardDilution);
    if (da !== db) return da - db;
  }

  return a.name.localeCompare(b.name, "ko");
}

export default function ProductsCatalog({
  products,
  materials,
  contaminants,
  productIdsByMaterial,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialMaterial = searchParams.get("material") ?? "";
  const initialContaminant = searchParams.get("contaminant") ?? "";
  const initialBrand = (searchParams.get("brand") ?? "").trim();

  const [q, setQ] = useState("");
  const [brand, setBrand] = useState(initialBrand);
  const [materialId, setMaterialId] = useState(initialMaterial);
  const [contaminantId, setContaminantId] = useState(initialContaminant);
  const [filtersOpen, setFiltersOpen] = useState(Boolean(initialMaterial || initialContaminant));
  const [sort, setSort] = useState<SortKey>("name");
  const listRef = useRef<HTMLUListElement>(null);

  const brands = useMemo(() => listBrands(products), [products]);
  const [brandsExpanded, setBrandsExpanded] = useState(false);

  const featuredBrands = useMemo(() => brands.slice(0, TOP_BRAND_COUNT), [brands]);
  const moreBrands = useMemo(() => brands.slice(TOP_BRAND_COUNT), [brands]);
  const visibleBrands = useMemo(() => {
    if (brandsExpanded) return brands;
    const selected = brand ? brands.find((b) => b.name === brand) : null;
    if (selected && !featuredBrands.some((b) => b.name === selected.name)) {
      return [...featuredBrands, selected];
    }
    return featuredBrands;
  }, [brand, brands, brandsExpanded, featuredBrands]);

  const searchKey = searchParams.toString();
  useEffect(() => {
    const params = new URLSearchParams(searchKey);
    if (brand) params.set("brand", brand);
    else params.delete("brand");
    const next = params.toString();
    if (next === searchKey) return;
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [brand, pathname, router, searchKey]);

  const baseList = useMemo(() => {
    const list = filterByProblem(
      products,
      materialId,
      contaminantId,
      productIdsByMaterial,
      brand,
    );
    return [...list].sort((a, b) => compareProducts(a, b, sort));
  }, [products, materialId, contaminantId, productIdsByMaterial, brand, sort]);

  const query = q.trim();
  const matchIds = useMemo(() => {
    if (!query) return null;
    return new Set(baseList.filter((p) => matchesQuery(p, query)).map((p) => p.id));
  }, [baseList, query]);

  const displayList = useMemo(() => {
    if (!matchIds) return baseList;
    const hit = baseList.filter((p) => matchIds.has(p.id));
    const rest = baseList.filter((p) => !matchIds.has(p.id));
    return [...hit, ...rest];
  }, [baseList, matchIds]);

  const matchCount = matchIds ? matchIds.size : baseList.length;

  useEffect(() => {
    if (!matchIds || matchIds.size === 0) return;
    const firstId = displayList.find((p) => matchIds.has(p.id))?.id;
    if (!firstId || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-product-id="${firstId}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [query, matchIds, displayList]);

  function onSearchSubmit(e: FormEvent) {
    e.preventDefault();
  }

  return (
    <div>
      <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-3xl">
        세정 제품
      </h1>
      <p className="mt-2 text-[14px] text-[#8b95a1]">브랜드·약품명·용도·오염으로 찾으세요.</p>

      <form className="mt-5" onSubmit={onSearchSubmit} role="search">
        <label htmlFor="product-search" className="sr-only">
          제품 검색
        </label>
        <input
          id="product-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="제품명 · 브랜드 · 용도 · 오염으로 검색"
          autoComplete="off"
          enterKeyHint="search"
          className="w-full rounded-2xl border border-[#e5e8eb] bg-white px-4 py-3.5 text-[15px] text-[#191f28] outline-none placeholder:text-[#8b95a1] focus:border-[#3182f6] focus:ring-2 focus:ring-[#3182f6]/20"
        />
      </form>

      {brands.length > 0 ? (
        <div className="mt-4 overflow-hidden rounded-2xl bg-white p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-[#8b95a1]">브랜드</p>
            {moreBrands.length > 0 ? (
              <button
                type="button"
                onClick={() => setBrandsExpanded((v) => !v)}
                className="text-[13px] font-semibold text-[#3182f6] hover:underline"
              >
                {brandsExpanded ? "접기" : `더보기 ${moreBrands.length}`}
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="브랜드">
            <BrandChip active={!brand} onClick={() => setBrand("")}>
              전체
            </BrandChip>
            {visibleBrands.map((b) => (
              <BrandChip
                key={b.name}
                active={brand === b.name}
                onClick={() => setBrand(brand === b.name ? "" : b.name)}
              >
                {b.label}
                <span className="opacity-70">{b.count}</span>
              </BrandChip>
            ))}
          </div>
          {!brandsExpanded && moreBrands.length > 0 ? (
            <label className="mt-3 block">
              <span className="sr-only">다른 브랜드 선택</span>
              <select
                className="w-full rounded-xl border border-[#e5e8eb] bg-[#f2f4f6] px-3 py-2.5 text-[14px] font-semibold text-[#191f28] outline-none focus:border-[#3182f6]"
                value={moreBrands.some((b) => b.name === brand) ? brand : ""}
                onChange={(e) => setBrand(e.target.value)}
              >
                <option value="">다른 브랜드 선택</option>
                {moreBrands.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.label} ({b.count})
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className="text-[14px] font-semibold text-[#4e5968] underline-offset-2 hover:text-[#191f28] hover:underline"
        >
          {filtersOpen ? "재질·오염 필터 닫기" : "재질·오염으로 좁히기"}
        </button>
        {filtersOpen ? (
          <div className="mt-3 space-y-4 overflow-hidden rounded-2xl bg-white p-4">
            <div>
              <p className="text-[13px] font-bold text-[#8b95a1]">재질</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <FilterBtn active={!materialId} onClick={() => setMaterialId("")}>
                  전체
                </FilterBtn>
                {materials.map((m) => (
                  <FilterBtn
                    key={m.id}
                    active={materialId === m.id}
                    onClick={() => setMaterialId(m.id === materialId ? "" : m.id)}
                  >
                    {m.name}
                  </FilterBtn>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#8b95a1]">오염</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <FilterBtn active={!contaminantId} onClick={() => setContaminantId("")}>
                  전체
                </FilterBtn>
                {contaminants.map((c) => (
                  <FilterBtn
                    key={c.id}
                    active={contaminantId === c.id}
                    onClick={() => setContaminantId(c.id === contaminantId ? "" : c.id)}
                  >
                    {c.name}
                  </FilterBtn>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#8b95a1]">
          {brand ? `${brandLabelKo(brand)} · ` : ""}
          {query
            ? matchCount > 0
              ? `${baseList.length}개 중 ${matchCount}개 일치`
              : `${baseList.length}개 제품 · 일치 없음`
            : `${baseList.length}개 제품`}
        </p>
        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1" role="group" aria-label="정렬">
          <FilterBtn active={sort === "ph"} onClick={() => setSort("ph")}>
            pH순
          </FilterBtn>
          <FilterBtn active={sort === "name"} onClick={() => setSort("name")}>
            제품명순
          </FilterBtn>
          <FilterBtn active={sort === "dilution"} onClick={() => setSort("dilution")}>
            희석비율순
          </FilterBtn>
        </div>
      </div>

      <ul ref={listRef} className="mt-3 overflow-hidden rounded-2xl bg-white">
        {displayList.map((p, i) => {
          const isHit = !matchIds || matchIds.has(p.id);
          return (
            <li
              key={p.id}
              className={i < displayList.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
            >
              <ProductRow
                p={p}
                highlight={Boolean(query && isHit && matchCount > 0)}
                dimmed={Boolean(query && !isHit)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FilterBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-1.5 text-[14px] font-bold ${
        active
          ? "bg-[#f2f4f6] text-[#191f28]"
          : "bg-transparent text-[#8b95a1] hover:text-[#191f28]"
      }`}
    >
      {children}
    </button>
  );
}

function BrandChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-[14px] font-bold transition ${
        active
          ? "bg-[#3182f6] text-white"
          : "bg-[#f2f4f6] text-[#191f28] hover:bg-[#e8f3ff]"
      }`}
    >
      {children}
    </button>
  );
}
