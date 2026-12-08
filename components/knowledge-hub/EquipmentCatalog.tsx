"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { brandLabelKo } from "@/lib/knowledge-hub/brand-labels";
import type { EquipmentCategoryId } from "@/lib/knowledge-hub/equipment/types";

const TOP_BRAND_COUNT = 6;

export type EquipmentCardData = {
  id: string;
  name: string;
  categoryId: EquipmentCategoryId;
  categoryName: string;
  summary: string;
  placeHints?: string[];
  jobHints?: string[];
  imageUrl?: string | null;
  modelCount?: number;
};

export type EquipmentModelCardData = {
  id: string;
  equipmentId: string;
  equipmentName: string;
  categoryId: EquipmentCategoryId;
  categoryName: string;
  brand: string;
  name: string;
  summary: string;
  bestFor?: string[];
  imageUrl?: string | null;
};

type CategoryTab = {
  id: EquipmentCategoryId | "";
  name: string;
  blurb?: string;
};

type ViewMode = "kind" | "model";

type Props = {
  items: EquipmentCardData[];
  models: EquipmentModelCardData[];
  categories: CategoryTab[];
};

function useChips(item: EquipmentCardData): string[] {
  const raw = [...(item.placeHints ?? []), ...(item.jobHints ?? [])];
  return raw
    .map((s) => s.trim())
    .filter((t) => {
      if (!t) return false;
      if (t.length > 18) return false;
      return true;
    })
    .filter((t, i, a) => a.indexOf(t) === i)
    .slice(0, 3);
}

function listBrands(models: EquipmentModelCardData[]): { name: string; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of models) {
    const name = m.brand.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, label: brandLabelKo(name), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ko"));
}

function brandThumb(brand: string): string {
  const t = brandLabelKo(brand).trim();
  if (!t) return "기";
  return t.slice(0, 2);
}

function EquipmentRow({ item }: { item: EquipmentCardData }) {
  const chips = useChips(item);
  const hint = chips.join(" · ") || item.summary;

  return (
    <Link
      href={`/equipment/${item.id}`}
      className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#f2f4f6] text-[11px] font-bold text-[#4e5968]">
        {item.categoryName.slice(0, 2)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-[#8b95a1]">{item.categoryName}</span>
        <span className="mt-0.5 block break-keep text-[16px] font-bold tracking-tight text-[#191f28]">
          {item.name}
        </span>
        <span className="mt-0.5 block text-[13px] text-[#8b95a1] line-clamp-1">{hint}</span>
        {item.modelCount && item.modelCount > 0 ? (
          <span className="mt-1 block text-[12px] font-semibold text-[#3182f6]">
            브랜드·기종 {item.modelCount}개
          </span>
        ) : null}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
    </Link>
  );
}

function ModelRow({ model }: { model: EquipmentModelCardData }) {
  const brandKo = brandLabelKo(model.brand);
  const hint =
    (model.bestFor ?? [])
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(" · ") || model.summary;

  return (
    <Link
      href={`/equipment/${model.equipmentId}/models/${model.id}`}
      className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#f2f4f6] text-[13px] font-bold text-[#4e5968]">
        {brandThumb(model.brand)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold text-[#8b95a1]">{brandKo}</span>
        <span className="mt-0.5 block break-keep text-[16px] font-bold tracking-tight text-[#191f28]">
          {model.name}
        </span>
        <span className="mt-0.5 block text-[13px] text-[#8b95a1] line-clamp-1">
          {model.equipmentName}
          {hint ? ` · ${hint}` : ""}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
    </Link>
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
      className={`rounded-[10px] px-3 py-1.5 text-[14px] font-bold ${
        active
          ? "bg-[#f2f4f6] text-[#191f28]"
          : "bg-white text-[#8b95a1] hover:text-[#191f28]"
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

function ViewToggle({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="mt-4 inline-flex flex-wrap gap-1 rounded-xl bg-white p-1" role="group" aria-label="보기 방식">
      <FilterBtn active={mode === "kind"} onClick={() => onChange("kind")}>
        종류별
      </FilterBtn>
      <FilterBtn active={mode === "model"} onClick={() => onChange("model")}>
        브랜드·기종별
      </FilterBtn>
    </div>
  );
}

export default function EquipmentCatalog({ items, models, categories }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialView: ViewMode = searchParams.get("view") === "model" ? "model" : "kind";
  const initialBrand = (searchParams.get("brand") ?? "").trim();
  const initialCat = (searchParams.get("cat") ?? "").trim() as EquipmentCategoryId | "";

  const [view, setView] = useState<ViewMode>(initialView);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<EquipmentCategoryId | "">(
    categories.some((c) => c.id === initialCat) ? initialCat : "",
  );
  const [brand, setBrand] = useState(initialBrand);
  const [brandsExpanded, setBrandsExpanded] = useState(false);

  const query = q.trim().toLowerCase().replace(/\s+/g, "");

  const brands = useMemo(() => listBrands(models), [models]);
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
    if (view === "model") params.set("view", "model");
    else params.delete("view");

    if (view === "model" && brand) params.set("brand", brand);
    else params.delete("brand");

    if (cat) params.set("cat", cat);
    else params.delete("cat");

    const next = params.toString();
    if (next === searchKey) return;
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [brand, cat, pathname, router, searchKey, view]);

  const kindList = useMemo(() => {
    let rows = items;
    if (cat) rows = rows.filter((i) => i.categoryId === cat);
    if (query) {
      rows = rows.filter((i) => {
        const hay = [i.name, i.summary, i.categoryName, ...(i.placeHints ?? []), ...(i.jobHints ?? [])]
          .join(" ")
          .toLowerCase()
          .replace(/\s+/g, "");
        return hay.includes(query);
      });
    }
    return rows;
  }, [items, cat, query]);

  const modelList = useMemo(() => {
    let rows = models;
    if (brand) rows = rows.filter((m) => m.brand.trim() === brand);
    if (cat) rows = rows.filter((m) => m.categoryId === cat);
    if (query) {
      rows = rows.filter((m) => {
        const hay = [
          m.name,
          m.brand,
          brandLabelKo(m.brand),
          m.equipmentName,
          m.categoryName,
          m.summary,
          ...(m.bestFor ?? []),
        ]
          .join(" ")
          .toLowerCase()
          .replace(/\s+/g, "");
        return hay.includes(query);
      });
    }
    return rows;
  }, [models, brand, cat, query]);

  function onSearchSubmit(e: FormEvent) {
    e.preventDefault();
  }

  function switchView(next: ViewMode) {
    setView(next);
    if (next === "kind") setBrand("");
  }

  return (
    <div>
      <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-3xl">
        청소장비
      </h1>
      <p className="mt-2 text-[14px] text-[#8b95a1]">기종·작업에 맞는 장비를 고르세요.</p>

      <ViewToggle mode={view} onChange={switchView} />

      <form className="mt-4" onSubmit={onSearchSubmit} role="search">
        <label htmlFor="equipment-search" className="sr-only">
          장비 검색
        </label>
        <input
          id="equipment-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={
            view === "model"
              ? "브랜드 · 기종 · 장비명으로 검색"
              : "장비명 · 용도 · 작업으로 검색"
          }
          autoComplete="off"
          enterKeyHint="search"
          className="w-full rounded-2xl border border-[#e5e8eb] bg-white px-4 py-3.5 text-[15px] text-[#191f28] outline-none placeholder:text-[#8b95a1] focus:border-[#3182f6] focus:ring-2 focus:ring-[#3182f6]/20"
        />
      </form>

      <div className="mt-4 inline-flex flex-wrap gap-1 rounded-xl bg-white p-1">
        {categories.map((c) => (
          <FilterBtn key={c.id || "all"} active={cat === c.id} onClick={() => setCat(c.id)}>
            {c.name}
          </FilterBtn>
        ))}
      </div>

      {view === "model" && brands.length > 0 ? (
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

      <p className="mt-5 text-[14px] text-[#8b95a1]">
        {view === "model" ? (
          <>
            {brand ? `${brandLabelKo(brand)} · ` : ""}
            {modelList.length}개 기종
          </>
        ) : (
          <>{kindList.length}개 장비</>
        )}
      </p>

      {view === "kind" ? (
        kindList.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-[#e5e8eb] bg-white px-4 py-10 text-center text-[15px] text-[#8b95a1]">
            조건에 맞는 장비가 없습니다.
          </p>
        ) : (
          <ul className="mt-3 overflow-hidden rounded-2xl bg-white">
            {kindList.map((item, i) => (
              <li
                key={item.id}
                className={i < kindList.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
              >
                <EquipmentRow item={item} />
              </li>
            ))}
          </ul>
        )
      ) : modelList.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-[#e5e8eb] bg-white px-4 py-10 text-center text-[15px] text-[#8b95a1]">
          조건에 맞는 기종이 없습니다.
        </p>
      ) : (
        <ul className="mt-3 overflow-hidden rounded-2xl bg-white">
          {modelList.map((model, i) => (
            <li
              key={model.id}
              className={i < modelList.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
            >
              <ModelRow model={model} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
