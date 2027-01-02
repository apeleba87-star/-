"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { IntakeRow } from "@/lib/knowledge-hub/product-intake/store";
import type { DuplicateMatch } from "@/lib/knowledge-hub/product-intake/duplicates";

type Row = IntakeRow & { duplicates: DuplicateMatch[] };

type Props = {
  rows: Row[];
  materialNames: Record<string, string>;
  contaminantNames: Record<string, string>;
};

type Filter = "pending" | "approved" | "rejected" | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "대기" },
  { id: "approved", label: "승인됨" },
  { id: "rejected", label: "반려됨" },
  { id: "all", label: "전체" },
];

const STATUS_LABEL: Record<IntakeRow["intake_status"], string> = {
  pending: "대기",
  approved: "승인됨",
  rejected: "반려됨",
};

const STATUS_CLASS: Record<IntakeRow["intake_status"], string> = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-800",
  rejected: "bg-slate-100 text-slate-600",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-slate-400">없음</span>;
  return (
    <ul className="list-disc space-y-0.5 pl-5">
      {items.map((t, i) => (
        <li key={i} className="break-words">
          {t}
        </li>
      ))}
    </ul>
  );
}

function IdList({ ids, names }: { ids: string[]; names: Record<string, string> }) {
  if (!ids.length) return <span className="text-slate-400">없음</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {ids.map((id) => (
        <span key={id} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs">
          {names[id] ?? id} <span className="text-slate-400">({id})</span>
        </span>
      ))}
    </span>
  );
}

type ActionResult = { ok: true } | { ok: false; text: string };

async function postIntakeAction(
  id: string,
  body: { action: "approve" | "reject"; status: "draft" | "active"; note: string }
): Promise<ActionResult> {
  try {
    const res = await fetch(`/api/admin/product-intake/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      message?: string;
      errors?: { field: string; message: string }[];
    };
    if (!res.ok || !json.ok) {
      const detail = json.errors?.map((e) => `${e.field}: ${e.message}`).join(" / ");
      return {
        ok: false,
        text: [json.message ?? json.error ?? "처리에 실패했습니다.", detail].filter(Boolean).join(" — "),
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, text: "네트워크 오류가 발생했습니다." };
  }
}

function IntakeCard({
  row,
  materialNames,
  contaminantNames,
  selected,
  locked,
  onSelect,
}: {
  selected: boolean;
  locked: boolean;
  onSelect: (checked: boolean) => void;
  row: Row;
  materialNames: Record<string, string>;
  contaminantNames: Record<string, string>;
}) {
  const router = useRouter();
  const p = row.payload;
  const [publishStatus, setPublishStatus] = useState<"draft" | "active">("draft");
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const suggestions = row.suggested_taxonomy;
  const hasSuggestions =
    (suggestions?.materials?.length ?? 0) > 0 || (suggestions?.contaminants?.length ?? 0) > 0;

  async function act(action: "approve" | "reject") {
    if (busy || locked) return;
    if (action === "approve" && !confirmed) {
      setMessage({ kind: "error", text: "공개 확인에 체크해 주세요." });
      return;
    }
    if (
      action === "reject" &&
      !window.confirm("이 제안을 반려할까요? 같은 id 로는 다시 보낼 수 없습니다.")
    ) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const result = await postIntakeAction(row.id, { action, status: publishStatus, note });
    setBusy(false);
    if (!result.ok) {
      setMessage({ kind: "error", text: result.text });
      return;
    }
    setMessage({ kind: "ok", text: action === "approve" ? "승인했습니다." : "반려했습니다." });
    router.refresh();
  }

  return (
    <div className={`flex items-start rounded-xl border bg-white ${selected ? "border-teal-600 ring-1 ring-teal-600" : "border-slate-200"}`}>
    {row.intake_status === "pending" ? (
      <label className="flex cursor-pointer items-center py-3.5 pl-4 pr-1">
        <input
          type="checkbox"
          checked={selected}
          disabled={locked || busy}
          onChange={(e) => onSelect(e.target.checked)}
          aria-label={`${p.name} 선택`}
          className="h-4 w-4 accent-teal-700"
        />
      </label>
    ) : null}
    <details className="min-w-0 flex-1">
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLASS[row.intake_status]}`}>
          {STATUS_LABEL[row.intake_status]}
        </span>
        <span className="font-bold text-slate-900">{p.name}</span>
        <span className="text-sm text-slate-500">{p.brand}</span>
        <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{row.id}</code>
        {row.submit_count > 1 ? (
          <span className="text-xs text-slate-500">수정 전송 {row.submit_count - 1}회</span>
        ) : null}
        {row.duplicates.length > 0 ? (
          <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
            중복 가능 {row.duplicates.length}
          </span>
        ) : null}
        {row.intake_status === "pending" && p.confidence === "low" ? (
          <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-800">
            신뢰도 낮음
          </span>
        ) : null}
        {hasSuggestions ? (
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
            새 항목 제안
          </span>
        ) : null}
        <span className="ml-auto text-xs text-slate-400">{formatDate(row.created_at)}</span>
      </summary>

      <div className="space-y-5 border-t border-slate-100 px-4 py-4">
        {row.duplicates.length > 0 ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">이름·별칭이 겹치는 기존 제품</p>
            <ul className="mt-1 list-disc pl-5">
              {row.duplicates.map((d) => (
                <li key={d.id}>
                  {d.brand} · {d.name} <code className="text-xs">({d.id})</code>{" "}
                  <span className="text-xs">{d.level === "hard" ? "같은 브랜드" : "다른 브랜드"}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="요약">{p.summary ?? <span className="text-slate-400">없음</span>}</Field>
          <Field label="별칭">
            <List items={p.aliases} />
          </Field>
          <Field label="pH">
            {p.ph_type}
            {p.ph_approx ? ` · ${p.ph_approx}` : ""}
          </Field>
          <Field label="신뢰도">{p.confidence}</Field>
          <Field label="표준 희석">{p.standard_dilution ?? <span className="text-slate-400">없음</span>}</Field>
          <Field label="강한 희석">{p.strong_dilution ?? <span className="text-slate-400">없음</span>}</Field>
          <Field label="방치 시간">{p.dwell_time ?? <span className="text-slate-400">없음</span>}</Field>
          <Field label="용량">
            <List items={p.pack_sizes} />
          </Field>
          <Field label="주요 용도">
            <List items={p.main_use} />
          </Field>
          <Field label="적합 재질 (ID)">
            <IdList ids={p.compatible_material_ids} names={materialNames} />
          </Field>
          <Field label="사용 금지 재질 (ID)">
            <IdList ids={p.forbidden_material_ids} names={materialNames} />
          </Field>
          <Field label="제거 오염 (ID)">
            <IdList ids={p.contaminant_ids} names={contaminantNames} />
          </Field>
          <Field label="적합 재질 (원문)">
            <List items={p.materials_raw} />
          </Field>
          <Field label="제거 오염 (원문)">
            <List items={p.contaminants_raw} />
          </Field>
          <Field label="사용 금지 (원문)">
            <List items={p.forbidden_raw} />
          </Field>
        </dl>

        <Field label="주의사항 (warnings)">
          <List items={p.warnings} />
        </Field>

        <Field label="근거 자료">
          {row.sources?.length ? (
            <ul className="list-disc space-y-0.5 pl-5">
              {row.sources.map((s, i) => (
                <li key={i} className="break-words">
                  {s.type ? <span className="mr-1 text-xs text-slate-500">[{s.type}]</span> : null}
                  {s.url && /^https?:\/\//i.test(s.url) ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-teal-800 hover:underline"
                    >
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-slate-400">없음</span>
          )}
        </Field>

        {hasSuggestions ? (
          <Field label="새 재질·오염 제안 (사이트에 반영되지 않음 — 코드 마스터 추가 필요)">
            <ul className="list-disc space-y-0.5 pl-5">
              {suggestions.materials.map((s, i) => (
                <li key={`m${i}`}>
                  재질: {s.name}
                  {s.id_candidate ? ` (${s.id_candidate})` : ""}
                  {s.note ? ` — ${s.note}` : ""}
                </li>
              ))}
              {suggestions.contaminants.map((s, i) => (
                <li key={`c${i}`}>
                  오염: {s.name}
                  {s.id_candidate ? ` (${s.id_candidate})` : ""}
                  {s.note ? ` — ${s.note}` : ""}
                </li>
              ))}
            </ul>
          </Field>
        ) : null}

        {row.extra && Object.keys(row.extra).length > 0 ? (
          <Field label="추가 정보 (extra — 보관만, 공개 안 됨)">
            <pre className="max-h-64 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">
              {JSON.stringify(row.extra, null, 2)}
            </pre>
          </Field>
        ) : null}

        {row.intake_status === "pending" ? (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-semibold text-slate-700" htmlFor={`status-${row.id}`}>
                승인 시 상태
              </label>
              <select
                id={`status-${row.id}`}
                value={publishStatus}
                onChange={(e) => setPublishStatus(e.target.value as "draft" | "active")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="draft">draft (사례만 표시 · 검색 색인 제외)</option>
                <option value="active">active (정식 공개)</option>
              </select>
            </div>
            <p className="text-sm font-semibold text-red-700">
              승인하면 공개됩니다. draft 도 /products/{row.id} 주소로 누구나 볼 수 있고 목록 맨 아래에 나옵니다.
            </p>
            <label className="flex items-start gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              내용을 확인했고 공개해도 됩니다.
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="메모 (선택)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || locked}
                onClick={() => act("approve")}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {busy ? "처리 중…" : "승인하고 공개"}
              </button>
              <button
                type="button"
                disabled={busy || locked}
                onClick={() => act("reject")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                반려
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            {row.intake_status === "approved" ? (
              <p>
                {row.approved_status} 로 승인
                {row.reviewed_at ? ` · ${formatDate(row.reviewed_at)}` : ""}.{" "}
                <Link href={`/products/${row.id}`} className="font-semibold text-teal-800 hover:underline">
                  제품 페이지
                </Link>
              </p>
            ) : (
              <p>반려{row.reviewed_at ? ` · ${formatDate(row.reviewed_at)}` : ""}</p>
            )}
            {row.review_note ? <p className="mt-1 text-slate-600">메모: {row.review_note}</p> : null}
          </div>
        )}

        {message ? (
          <p
            className={`text-sm font-semibold ${message.kind === "ok" ? "text-emerald-700" : "text-red-700"}`}
            role="status"
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </details>
    </div>
  );
}

export default function AdminProductIntakePanel({ rows, materialNames, contaminantNames }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("pending");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<Set<string>>(new Set());
  const [publishStatus, setPublishStatus] = useState<"draft" | "active">("draft");
  const [confirmed, setConfirmed] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<{ approved: number; failed: { id: string; name: string; text: string }[] } | null>(null);
  const counts = {
    pending: rows.filter((r) => r.intake_status === "pending").length,
    approved: rows.filter((r) => r.intake_status === "approved").length,
    rejected: rows.filter((r) => r.intake_status === "rejected").length,
    all: rows.length,
  };
  const visible = filter === "all" ? rows : rows.filter((r) => r.intake_status === filter);
  const selectable = visible.filter((r) => r.intake_status === "pending" && !done.has(r.id));
  const chosen = selectable.filter((r) => selected.has(r.id));
  const allChosen = selectable.length > 0 && chosen.length === selectable.length;
  const risky = chosen.filter((r) => r.duplicates.length > 0 || r.payload.confidence === "low").length;
  const running = progress !== null;

  function updateSelection(next: Set<string>) {
    setSelected(next);
    setConfirmed(false);
  }

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    updateSelection(next);
  }

  async function approveSelected() {
    if (running || !confirmed || chosen.length === 0) return;
    const targets = chosen;
    const approved: string[] = [];
    const failed: { id: string; name: string; text: string }[] = [];
    setResult(null);
    for (const [i, row] of targets.entries()) {
      setProgress({ current: i + 1, total: targets.length });
      const r = await postIntakeAction(row.id, { action: "approve", status: publishStatus, note: "" });
      if (r.ok) approved.push(row.id);
      else failed.push({ id: row.id, name: row.payload.name, text: r.text });
    }
    setDone((prev) => new Set([...prev, ...approved]));
    updateSelection(new Set(failed.map((x) => x.id)));
    setResult({ approved: approved.length, failed });
    setProgress(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            disabled={running}
            onClick={() => {
              if (f.id !== filter) updateSelection(new Set());
              setFilter(f.id);
            }}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
              filter === f.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {f.label} {counts[f.id]}
          </button>
        ))}
      </div>

      {selectable.length > 0 ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={allChosen}
                ref={(el) => {
                  if (el) el.indeterminate = chosen.length > 0 && !allChosen;
                }}
                disabled={running}
                onChange={(e) => updateSelection(new Set(e.target.checked ? selectable.map((r) => r.id) : []))}
                className="h-4 w-4 accent-teal-700"
              />
              전체 선택
            </label>
            <span className="text-sm text-slate-600">
              {chosen.length}/{selectable.length}개 선택
            </span>
            <label className="sr-only" htmlFor="bulk-status">
              일괄 승인 시 상태
            </label>
            <select
              id="bulk-status"
              value={publishStatus}
              disabled={running}
              onChange={(e) => {
                setPublishStatus(e.target.value as "draft" | "active");
                setConfirmed(false);
              }}
              className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm sm:ml-auto"
            >
              <option value="draft">draft (사례만 표시 · 검색 색인 제외)</option>
              <option value="active">active (정식 공개)</option>
            </select>
            <button
              type="button"
              disabled={running || !confirmed || chosen.length === 0}
              onClick={approveSelected}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {progress ? `처리 중… ${progress.current}/${progress.total}` : `선택한 ${chosen.length}개 승인하고 공개`}
            </button>
          </div>
          {chosen.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-red-700">
                승인하면 공개됩니다. draft 도 제품 주소로 누구나 볼 수 있고 목록 맨 아래에 나옵니다.
                {risky > 0 ? ` 선택한 제품 중 ${risky}개는 중복 가능성이 있거나 신뢰도가 낮습니다.` : ""}
              </p>
              <label className="flex items-start gap-2 text-sm text-slate-800">
                <input
                  type="checkbox"
                  checked={confirmed}
                  disabled={running}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                선택한 {chosen.length}개의 내용을 확인했고 공개해도 됩니다.
              </label>
            </div>
          ) : null}
        </div>
      ) : null}

      {result ? (
        <div
          role="status"
          className={`rounded-xl border p-4 text-sm ${
            result.failed.length ? "border-red-200 bg-red-50 text-red-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <p className="font-semibold">
            {result.approved}개 승인 완료{result.failed.length ? `, ${result.failed.length}개 실패` : ""}
          </p>
          {result.failed.length ? (
            <ul className="mt-1 list-disc pl-5">
              {result.failed.map((x) => (
                <li key={x.id}>
                  {x.name}: {x.text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          표시할 항목이 없습니다.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((row) => (
            <IntakeCard
              key={row.id}
              row={row}
              materialNames={materialNames}
              contaminantNames={contaminantNames}
              selected={selected.has(row.id) && !done.has(row.id)}
              locked={running || done.has(row.id)}
              onSelect={(checked) => toggle(row.id, checked)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
