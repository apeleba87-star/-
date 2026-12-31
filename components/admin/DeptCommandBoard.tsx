"use client";

import { useState } from "react";
import {
  COMMAND_DEPTS,
  COMMAND_MEETINGS,
  COMMAND_STEPS,
  commandStepText,
  type DeptId,
  type DeptWork,
  type StepNo,
} from "@/lib/admin/dept-command";

function ProcessBar({ current }: { current: StepNo }) {
  return (
    <ol className="flex items-start">
      {COMMAND_STEPS.map((step, index) => {
        const done = step.no < current;
        const active = step.no === current;
        return (
          <li key={step.no} className="flex min-w-0 flex-1 items-start">
            <div className="flex w-10 shrink-0 flex-col items-center gap-1">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                  active
                    ? "bg-[#3182f6] text-white"
                    : done
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {step.no}
              </span>
              <span
                className={`text-[11px] ${
                  active ? "font-bold text-slate-900" : "text-slate-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < COMMAND_STEPS.length - 1 ? (
              <span
                className={`mt-3 h-0.5 min-w-0 flex-1 ${
                  done ? "bg-[#3182f6]" : "bg-slate-200"
                }`}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ProcessDetail({
  head,
  work,
}: {
  head: string;
  work: DeptWork;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">{head} 과정</h2>
        <p className="text-sm text-slate-500">{work.status}</p>
      </div>
      <ol className="space-y-0">
        {COMMAND_STEPS.map((step, index) => {
          const active = step.no === work.step;
          const done = step.no < work.step;
          return (
            <li key={step.no} className="flex gap-3">
              <div className="flex w-7 flex-col items-center">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    active
                      ? "bg-[#3182f6] text-white"
                      : done
                        ? "bg-slate-800 text-white"
                        : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {step.no}
                </span>
                {index < COMMAND_STEPS.length - 1 ? (
                  <span
                    className={`w-0.5 flex-1 ${done ? "bg-[#3182f6]" : "bg-slate-200"}`}
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1 pb-5">
                <p className="text-sm font-bold text-slate-900">{step.label}</p>
                <p
                  className={`mt-1 text-sm leading-6 ${
                    active ? "text-slate-900" : "text-slate-600"
                  }`}
                >
                  {commandStepText(work, step.no)}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function DeptCommandBoard() {
  const [meetingId, setMeetingId] = useState(COMMAND_MEETINGS[0]?.id ?? "");
  const [openDept, setOpenDept] = useState<DeptId | null>(null);
  const meeting =
    COMMAND_MEETINGS.find((item) => item.id === meetingId) ?? COMMAND_MEETINGS[0];
  const opened = openDept
    ? COMMAND_DEPTS.find((dept) => dept.id === openDept)
    : null;
  const openedWork = openDept && meeting ? meeting.depts[openDept] : null;

  if (!meeting) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">총괄 보드</h1>
        <p className="mt-1 text-sm text-slate-500">
          먼저 핵심만 보고, 필요한 부서만 눌러 지시부터 다음까지 확인합니다.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {COMMAND_MEETINGS.map((item) => {
          const active = item.id === meeting.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMeetingId(item.id);
                setOpenDept(null);
              }}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                active
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {item.short}
            </button>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold text-slate-400">
          대표 지시 · {meeting.date} · {meeting.title}
        </p>
        <p className="mt-2 text-base font-semibold leading-7 text-slate-900">
          {meeting.ceoOrder}
        </p>
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        {COMMAND_DEPTS.map((dept) => {
          const work = meeting.depts[dept.id];
          const active = openDept === dept.id;
          return (
            <article
              key={dept.id}
              className={`rounded-2xl border bg-white p-4 ${
                active ? "border-[#3182f6]" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${dept.accent}`} />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{dept.name}</p>
                    <p className="text-xs text-slate-500">{dept.head}</p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {work.status}
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold leading-6 text-slate-900">
                {work.core}
              </p>
              <p className="mt-1 text-sm text-slate-500">지금 · {work.now}</p>
              <div className="mt-4">
                <ProcessBar current={work.step} />
              </div>
              <button
                type="button"
                onClick={() => setOpenDept(active ? null : dept.id)}
                className={`mt-4 rounded-lg px-3 py-2 text-sm font-semibold ${
                  active
                    ? "bg-[#3182f6] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {active ? "상세 닫기" : "과정 자세히"}
              </button>
            </article>
          );
        })}
      </div>

      {opened && openedWork ? (
        <ProcessDetail head={opened.head} work={openedWork} />
      ) : null}

      <details className="rounded-2xl border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer text-sm font-bold text-slate-800">
          이전 회의록 {COMMAND_MEETINGS.length}건
        </summary>
        <ul className="mt-4 space-y-4">
          {COMMAND_MEETINGS.map((item) => (
            <li key={item.id}>
              <p className="text-sm font-semibold text-slate-900">
                {item.date} · {item.title}
              </p>
              <p className="mt-1 text-sm text-slate-500">{item.ceoOrder}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
