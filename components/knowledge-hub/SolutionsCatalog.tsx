"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { SolutionCardData } from "@/lib/knowledge-hub/solutions/view-types";
import {
  HOME_SPACE_ORDER,
  KITCHEN_PART_ORDER,
  PLACE_SPACE_ORDER,
  PRIMARY_PLACE_ORDER,
  getPlaceLabel,
  getSpaceLabel,
  spaceIdsForUiSelection,
} from "@/lib/knowledge-hub/solutions/taxonomy";

export type { SolutionCardData };

type Props = {
  pages: SolutionCardData[];
  title?: string;
  subtitle?: string;
};

type Step = "place" | "space" | "part" | "list";

type SpaceChoice = {
  /** UI selection key (restroom for home bath combo) */
  id: string;
  label: string;
  matchIds: string[];
  n: number;
  comingSoon?: boolean;
};

const STEP_META: Record<
  Step,
  { ask: string; nextHint: string; currentLabel: string }
> = {
  place: {
    ask: "어디에서 청소하나요?",
    nextHint: "다음 · 공간 고르기",
    currentLabel: "장소",
  },
  space: {
    ask: "어느 공간인가요?",
    nextHint: "다음 · 부위 고르기",
    currentLabel: "공간",
  },
  part: {
    ask: "어느 부위인가요?",
    nextHint: "다음 · 오염 고르기",
    currentLabel: "부위",
  },
  list: {
    ask: "어떤 오염인가요?",
    nextHint: "오염 가이드로 이동",
    currentLabel: "오염",
  },
};

function countBySpace(pages: SolutionCardData[], placeId: string): Map<string, number> {
  const bySpace = new Map<string, number>();
  for (const p of pages) {
    if (p.placeId !== placeId) continue;
    bySpace.set(p.spaceId, (bySpace.get(p.spaceId) ?? 0) + 1);
  }
  return bySpace;
}

export default function SolutionsCatalog({
  pages,
  title = "오염으로 찾기",
  subtitle = "장소 → 공간 → 부위 → 오염 순으로 고르거나, 위에서 검색하세요.",
}: Props) {
  const [q, setQ] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [spaceId, setSpaceId] = useState("");
  const [partId, setPartId] = useState("");

  const query = q.trim().toLowerCase().replace(/\s+/g, "");

  const searchHits = useMemo(() => {
    if (!query) return [];
    return pages.filter((p) => {
      const hay = [p.title, p.placeLabel, p.spaceLabel, p.partLabel]
        .join(" ")
        .toLowerCase()
        .replace(/\s+/g, "");
      return hay.includes(query);
    });
  }, [pages, query]);

  const places = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of pages) {
      count.set(p.placeId, (count.get(p.placeId) ?? 0) + 1);
    }
    return PRIMARY_PLACE_ORDER.map((id) => ({
      id,
      label: getPlaceLabel(id),
      n: count.get(id) ?? 0,
    }));
  }, [pages]);

  const spaces: SpaceChoice[] = useMemo(() => {
    if (!placeId) return [];

    const bySpace = countBySpace(pages, placeId);
    const order = PLACE_SPACE_ORDER[placeId as keyof typeof PLACE_SPACE_ORDER] ?? HOME_SPACE_ORDER;

    const fromOrder: SpaceChoice[] = order.map((id) => {
      const matchIds = spaceIdsForUiSelection(placeId, id);
      const n = matchIds.reduce((sum, sid) => sum + (bySpace.get(sid) ?? 0), 0);
      return {
        id,
        label: getSpaceLabel(id, placeId),
        matchIds,
        n,
        comingSoon: n === 0,
      };
    });

    for (const [sid, n] of bySpace) {
      if (fromOrder.some((s) => s.matchIds.includes(sid))) continue;
      fromOrder.push({
        id: sid,
        label: getSpaceLabel(sid, placeId),
        matchIds: [sid],
        n,
        comingSoon: false,
      });
    }
    return fromOrder;
  }, [pages, placeId]);

  const activeSpace = spaces.find((s) => s.id === spaceId);
  const matchSpaceIds = activeSpace?.matchIds ?? (spaceId ? spaceIdsForUiSelection(placeId, spaceId) : []);

  const parts = useMemo(() => {
    if (!placeId || !spaceId) return [];
    const map = new Map<string, { id: string; label: string; n: number }>();
    for (const p of pages) {
      if (p.placeId !== placeId) continue;
      if (!matchSpaceIds.includes(p.spaceId)) continue;
      const cur = map.get(p.partId);
      if (cur) cur.n += 1;
      else map.set(p.partId, { id: p.partId, label: p.partLabel, n: 1 });
    }
    const list = [...map.values()];
    if (spaceId === "kitchen") {
      list.sort((a, b) => {
        const ai = KITCHEN_PART_ORDER.indexOf(a.id as (typeof KITCHEN_PART_ORDER)[number]);
        const bi = KITCHEN_PART_ORDER.indexOf(b.id as (typeof KITCHEN_PART_ORDER)[number]);
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
      });
    }
    return list;
  }, [pages, placeId, spaceId, matchSpaceIds]);

  const finalList = useMemo(() => {
    if (!placeId || !spaceId || !partId) return [];
    return pages.filter(
      (p) =>
        p.placeId === placeId && matchSpaceIds.includes(p.spaceId) && p.partId === partId,
    );
  }, [pages, placeId, spaceId, partId, matchSpaceIds]);

  const step: Step = !placeId ? "place" : !spaceId ? "space" : !partId ? "part" : "list";
  const meta = STEP_META[step];

  const placeLabel = places.find((p) => p.id === placeId)?.label;
  const spaceLabel = activeSpace?.label;
  const partLabel = parts.find((p) => p.id === partId)?.label;

  function goBack() {
    if (step === "list") setPartId("");
    else if (step === "part") setSpaceId("");
    else if (step === "space") setPlaceId("");
  }

  function jumpTo(target: Step) {
    if (target === "place") {
      setPlaceId("");
      setSpaceId("");
      setPartId("");
      return;
    }
    if (target === "space") {
      setSpaceId("");
      setPartId("");
      return;
    }
    if (target === "part") {
      setPartId("");
    }
  }

  const searching = Boolean(query);
  const trail = [
    placeLabel ? { step: "place" as const, label: placeLabel } : null,
    spaceLabel ? { step: "space" as const, label: spaceLabel } : null,
    partLabel ? { step: "part" as const, label: partLabel } : null,
  ].filter(Boolean) as { step: Step; label: string }[];

  return (
    <div>
      <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 text-[15px] text-[#8b95a1]">{subtitle}</p>

      <div className="relative mt-5">
        <label htmlFor="solution-search" className="sr-only">
          검색어 검색
        </label>
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8b95a1]"
          aria-hidden
        />
        <input
          id="solution-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="예: 변기 요석, 수전 물때, 실리콘 곰팡이"
          autoComplete="off"
          enterKeyHint="search"
          className="w-full rounded-2xl border border-[#e5e8eb] bg-white py-3.5 pl-12 pr-4 text-[15px] text-[#191f28] outline-none placeholder:text-[#8b95a1] focus:border-[#3182f6] focus:ring-2 focus:ring-[#3182f6]/20"
        />
      </div>

      {searching ? (
        <div className="mt-5">
          <p className="mb-2 text-[13px] font-bold text-[#8b95a1]">
            검색 결과 · {searchHits.length}건
          </p>
          {searchHits.length ? (
            <ul className="overflow-hidden rounded-2xl bg-white">
              {searchHits.map((p, i) => (
                <li
                  key={p.id}
                  className={i < searchHits.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
                >
                  <Link
                    href={p.path}
                    className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ff] text-[11px] font-bold text-[#3182f6]">
                      가이드
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold text-[#191f28]">
                        {shortContaminantTitle(p.title, p.placeLabel, p.spaceLabel, p.partLabel)}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-[#8b95a1]">
                        {p.placeLabel} · {p.spaceLabel} · {p.partLabel}
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl bg-white px-4 py-10 text-center text-[14px] text-[#8b95a1]">
              일치하는 검색어가 없습니다.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <StepProgress step={step} />

          {step !== "place" ? (
            <div className="mt-3 mb-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#3182f6] hover:underline"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                이전
              </button>
              <nav className="flex flex-wrap items-center gap-1 text-[13px]" aria-label="선택 경로">
                {trail.map((t, i) => (
                  <span key={t.step} className="inline-flex items-center gap-1">
                    {i > 0 ? <span className="text-[#b0b8c1]">›</span> : null}
                    <button
                      type="button"
                      onClick={() => jumpTo(t.step)}
                      className="rounded-md px-1.5 py-0.5 font-bold text-[#191f28] hover:bg-[#e8f3ff]"
                    >
                      {t.label}
                    </button>
                  </span>
                ))}
                <span className="text-[#b0b8c1]">›</span>
                <span className="font-bold text-[#3182f6]">{meta.currentLabel}</span>
              </nav>
            </div>
          ) : null}

          <p className="mb-2 text-[13px] font-bold text-[#8b95a1]">{meta.ask}</p>

          {step === "place" ? (
            <ChoiceList>
              {places.map((pl) => (
                <ChoiceRow
                  key={pl.id}
                  label={pl.label}
                  badge="장소"
                  hint={
                    pl.n
                      ? `${pl.n}개 가이드 · ${STEP_META.place.nextHint}`
                      : "준비중"
                  }
                  disabled={pl.n === 0}
                  onClick={() => {
                    if (!pl.n) return;
                    setPlaceId(pl.id);
                    setSpaceId("");
                    setPartId("");
                  }}
                />
              ))}
            </ChoiceList>
          ) : null}

          {step === "space" ? (
            <ChoiceList>
              {spaces.map((sp) => (
                <ChoiceRow
                  key={sp.id}
                  label={sp.label}
                  badge="공간"
                  hint={
                    sp.comingSoon
                      ? "준비중"
                      : `${sp.n}개 · ${STEP_META.space.nextHint}`
                  }
                  disabled={sp.comingSoon}
                  onClick={() => {
                    if (sp.comingSoon) return;
                    setSpaceId(sp.id);
                    setPartId("");
                  }}
                />
              ))}
            </ChoiceList>
          ) : null}

          {step === "part" ? (
            <ChoiceList>
              {parts.map((pt) => (
                <ChoiceRow
                  key={pt.id}
                  label={pt.label}
                  badge="부위"
                  hint={`${pt.n}개 오염 · ${STEP_META.part.nextHint}`}
                  onClick={() => setPartId(pt.id)}
                />
              ))}
            </ChoiceList>
          ) : null}

          {step === "list" ? (
            <ChoiceList>
              {finalList.map((p) => (
                <li key={p.id} className="border-b border-[#e5e8eb] last:border-b-0">
                  <Link
                    href={p.path}
                    className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ff] text-[11px] font-bold text-[#3182f6]">
                      오염
                    </span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
                        {shortContaminantTitle(
                          p.title,
                          p.placeLabel,
                          p.spaceLabel,
                          p.partLabel,
                        )}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-[#8b95a1]">
                        {placeLabel} · {spaceLabel} · {partLabel} · 가이드 보기
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ChoiceList>
          ) : null}
        </div>
      )}
    </div>
  );
}

function StepProgress({ step }: { step: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "place", label: "장소" },
    { id: "space", label: "공간" },
    { id: "part", label: "부위" },
    { id: "list", label: "오염" },
  ];
  const idx = steps.findIndex((s) => s.id === step);

  return (
    <ol className="flex items-center gap-1 rounded-xl bg-white p-1" aria-label="찾기 단계">
      {steps.map((s, i) => {
        const active = i === idx;
        const done = i < idx;
        return (
          <li key={s.id} className="min-w-0 flex-1">
            <span
              className={`flex items-center justify-center rounded-[10px] px-1 py-2 text-[12px] font-bold ${
                active
                  ? "bg-[#3182f6] text-white"
                  : done
                    ? "bg-[#e8f3ff] text-[#3182f6]"
                    : "text-[#8b95a1]"
              }`}
            >
              {i + 1}.{s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ChoiceList({ children }: { children: ReactNode }) {
  return <ul className="overflow-hidden rounded-2xl bg-white">{children}</ul>;
}

function ChoiceRow({
  label,
  badge,
  hint,
  onClick,
  disabled,
}: {
  label: string;
  badge: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <li className="border-b border-[#e5e8eb] last:border-b-0">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
          disabled
            ? "cursor-not-allowed opacity-45"
            : "hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
        }`}
      >
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold ${
            disabled ? "bg-[#f2f4f6] text-[#8b95a1]" : "bg-[#f2f4f6] text-[#4e5968]"
          }`}
        >
          {badge}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
            {label}
          </span>
          <span className="mt-0.5 block text-[13px] text-[#8b95a1]">{hint}</span>
        </span>
        {!disabled ? (
          <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
        ) : null}
      </button>
    </li>
  );
}

function shortContaminantTitle(
  title: string,
  placeLabel: string,
  spaceLabel: string,
  partLabel: string,
): string {
  let t = title;
  const spaceVariants = [spaceLabel, "화장실", "욕실", "화장실·욕실"];
  for (const space of spaceVariants) {
    for (const prefix of [
      `${placeLabel} ${space} ${partLabel} `,
      `${placeLabel} ${space} `,
      `${placeLabel} `,
    ]) {
      if (t.startsWith(prefix)) {
        t = t.slice(prefix.length);
        return t.replace(/\s*제거\s*$/, "") || title;
      }
    }
  }
  return t.replace(/\s*제거\s*$/, "") || title;
}
