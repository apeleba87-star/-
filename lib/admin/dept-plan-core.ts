/** 부서 실행계획. 각 부장이 나중에 하기로 한 일을 여기에 적고, 끝나면 status를 done으로 바꾼다. */

import type { DeptId } from "@/lib/admin/dept-command";

export type PlanStatus = "todo" | "doing" | "waiting" | "hold" | "done";

export type DeptPlan = {
  id: string;
  dept: DeptId;
  title: string;
  /** 실행일 YYYY-MM-DD (KST). 날짜가 없으면 일정 미정으로 분류 */
  due?: string;
  /** 약속한 시점이 없어 정리하면서 잡은 날짜 */
  estimated?: boolean;
  status: PlanStatus;
  detail: string;
  /** 판단 기준이나 먼저 필요한 것 */
  goal?: string;
  /** 언제, 어떤 자리에서 나온 계획인지 */
  source: string;
  link?: { href: string; label: string };
};

export const PLAN_STATUS: Record<PlanStatus, string> = {
  todo: "예정",
  doing: "진행 중",
  waiting: "결정 대기",
  hold: "보류",
  done: "완료",
};

export const DEPT_HEAD: Record<DeptId, string> = { growth: "성장부장", experiment: "실험부장", dev: "개발부장" };

export type PlanRange = "week" | "next" | "month" | "later" | "open" | "done";

const DAY = 864e5;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function todayKst(now = Date.now()): string {
  return toDay(now + 9 * 36e5);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toMs(to) - toMs(from)) / DAY);
}

/** 월요일~일요일 */
export function weekRange(today: string, offset = 0): [string, string] {
  const ms = toMs(today);
  const mon = ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY + offset * 7 * DAY;
  return [toDay(mon), toDay(mon + 6 * DAY)];
}

export function monthRange(today: string): [string, string] {
  const d = new Date(toMs(today));
  return [toDay(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)), toDay(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))];
}

export function isOverdue(p: DeptPlan, today: string): boolean {
  return p.status !== "done" && !!p.due && p.due < today;
}

export function plansIn(range: PlanRange, today: string, plans: DeptPlan[]): DeptPlan[] {
  const sorted = [...plans].sort((a, b) => (a.due ?? "").localeCompare(b.due ?? ""));
  if (range === "done") return sorted.filter((p) => p.status === "done").reverse();
  const open = sorted.filter((p) => p.status !== "done");
  if (range === "open") return open.filter((p) => !p.due);
  const dated = open.filter((p): p is DeptPlan & { due: string } => !!p.due);
  if (range === "later") return dated.filter((p) => p.due > monthRange(today)[1]);
  const [from, to] = range === "month" ? monthRange(today) : weekRange(today, range === "next" ? 1 : 0);
  return dated.filter((p) => p.due >= from && p.due <= to);
}
