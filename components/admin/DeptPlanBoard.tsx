"use client";

import Link from "next/link";
import { useState } from "react";
import type { DeptId } from "@/lib/admin/dept-command";
import {
  DEPT_HEAD, PLAN_STATUS, daysBetween, isOverdue, monthRange, plansIn, weekRange,
  type DeptPlan, type PlanRange, type PlanStatus,
} from "@/lib/admin/dept-plan-core";

const RANGES: { id: PlanRange; label: string }[] = [
  { id: "week", label: "이번 주" },
  { id: "next", label: "다음 주" },
  { id: "month", label: "이번 달" },
  { id: "later", label: "다음 달 이후" },
  { id: "open", label: "일정 미정" },
  { id: "done", label: "완료" },
];

const TONE: Record<PlanStatus, string> = {
  todo: "text-slate-700",
  doing: "text-blue-700",
  waiting: "text-amber-800",
  hold: "text-slate-600",
  done: "text-emerald-800",
};

const WD = "일월화수목금토";
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
const mdw = (d: string) => `${md(d)} (${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;

function dday(p: DeptPlan, today: string): string {
  if (!p.due || p.status === "done") return "";
  const n = daysBetween(today, p.due);
  return n === 0 ? "오늘" : n > 0 ? `${n}일 뒤` : `${-n}일 지남`;
}

function PlanRow({ p, today }: { p: DeptPlan; today: string }) {
  const late = isOverdue(p, today);
  const external = p.link?.href.startsWith("http");
  return (
    <li className="border-t border-slate-200 first:border-t-0">
      <details>
        <summary className="flex cursor-pointer list-none gap-3 px-4 py-3.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <span className="w-[76px] shrink-0 text-[14px] leading-6">
            <span className={`block font-bold ${late ? "text-red-700" : "text-slate-900"}`}>{p.due ? mdw(p.due) : "미정"}</span>
            <span className={`block text-[13px] ${late ? "font-bold text-red-700" : "text-slate-600"}`}>
              {dday(p, today)}
              {p.estimated ? <span className="block">예상일</span> : null}
            </span>
          </span>
          <span className="min-w-0 flex-1 break-keep">
            <span className="block text-[16px] font-bold leading-6 text-slate-900">{p.title}</span>
            <span className="mt-0.5 block text-[14px] text-slate-600">
              {DEPT_HEAD[p.dept]} · <span className={`font-semibold ${TONE[p.status]}`}>{PLAN_STATUS[p.status]}</span>
            </span>
          </span>
          <span aria-hidden className="text-slate-500">⌄</span>
        </summary>
        <div className="space-y-2 break-keep px-4 pb-4 text-[15px] leading-6 text-slate-800 sm:pl-[104px]">
          <p>{p.detail}</p>
          {p.goal ? <p><strong>기준</strong> {p.goal}</p> : null}
          <p className="text-[14px] text-slate-600">출처: {p.source}</p>
          {p.link ? (
            external ? (
              <a href={p.link.href} target="_blank" rel="noreferrer" className="inline-block py-1 font-semibold text-blue-700 underline">{p.link.label}</a>
            ) : (
              <Link href={p.link.href} className="inline-block py-1 font-semibold text-blue-700 underline">{p.link.label}</Link>
            )
          ) : null}
        </div>
      </details>
    </li>
  );
}

function List({ items, today }: { items: DeptPlan[]; today: string }) {
  return (
    <ul className="overflow-hidden rounded-lg border border-slate-300 bg-white">
      {items.map((p) => <PlanRow key={p.id} p={p} today={today} />)}
    </ul>
  );
}

export default function DeptPlanBoard({
  plans, routines, today,
}: {
  plans: DeptPlan[];
  routines: { dept: DeptId; title: string; detail: string }[];
  today: string;
}) {
  const [range, setRange] = useState<PlanRange>("week");
  const [dept, setDept] = useState<DeptId | "all">("all");
  const mine = plans.filter((p) => dept === "all" || p.dept === dept);
  const overdue = mine.filter((p) => isOverdue(p, today));
  const items = plansIn(range, today, mine).filter((p) => !isOverdue(p, today));
  const span = range === "week" ? weekRange(today) : range === "next" ? weekRange(today, 1) : range === "month" ? monthRange(today) : null;
  const chip = (on: boolean) =>
    `min-h-[40px] rounded-md border px-3 text-[15px] font-semibold ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">실행계획</h1>
        <p className="mt-1 text-[15px] text-slate-700">각 부장이 하기로 한 일입니다. 항목을 누르면 내용이 열립니다.</p>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2" role="group" aria-label="기간">
          {RANGES.map((r) => (
            <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)} className={chip(range === r.id)}>
              {r.label} {plansIn(r.id, today, mine).filter((p) => !isOverdue(p, today)).length}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="담당">
          {(["all", "growth", "experiment", "dev"] as const).map((d) => (
            <button key={d} type="button" aria-pressed={dept === d} onClick={() => setDept(d)} className={chip(dept === d)}>
              {d === "all" ? "전체" : DEPT_HEAD[d]}
            </button>
          ))}
        </div>
      </div>

      {overdue.length && range !== "done" ? (
        <section>
          <h2 className="mb-2 text-lg font-bold text-red-700">기한 지남 {overdue.length}건</h2>
          <List items={overdue} today={today} />
        </section>
      ) : null}

      <section>
        <h2 className="mb-2 text-lg font-bold text-slate-900">
          {RANGES.find((r) => r.id === range)!.label}
          {span ? <span className="ml-2 text-[15px] font-medium text-slate-600">{md(span[0])} ~ {md(span[1])}</span> : null}
        </h2>
        {items.length ? <List items={items} today={today} /> : (
          <p className="rounded-lg border border-slate-300 bg-white px-4 py-6 text-[15px] text-slate-700">해당하는 계획이 없습니다.</p>
        )}
        {items.some((p) => p.estimated) ? (
          <p className="mt-2 text-[14px] text-slate-600">‘예상일’은 정해진 날짜가 없어 정리하면서 잡은 일정입니다.</p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold text-slate-900">매주 하는 일</h2>
        <ul className="rounded-lg border border-slate-300 bg-white">
          {routines.filter((r) => dept === "all" || r.dept === dept).map((r) => (
            <li key={r.title} className="break-keep border-t border-slate-200 px-4 py-3 first:border-t-0">
              <p className="text-[16px] font-bold text-slate-900">{r.title} <span className="text-[14px] font-medium text-slate-600">{DEPT_HEAD[r.dept]}</span></p>
              <p className="mt-0.5 text-[15px] leading-6 text-slate-700">{r.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
