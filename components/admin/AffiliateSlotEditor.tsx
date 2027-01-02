"use client";

import { useState } from "react";

export type AffiliateSlot = {
  id: string;
  name: string;
  group: "supply" | "equipment";
  salesUrl: string;
  salesLabel: string;
};

const input = "rounded-lg border border-slate-300 px-3 py-2 text-sm";

function SlotRow({ slot }: { slot: AffiliateSlot }) {
  const [saved, setSaved] = useState({ url: slot.salesUrl, label: slot.salesLabel });
  const [url, setUrl] = useState(slot.salesUrl);
  const [label, setLabel] = useState(slot.salesLabel);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(clear: boolean) {
    const next = clear ? { url: "", label: "" } : { url: url.trim(), label: label.trim() };
    if (!clear && !/^https?:\/\//i.test(next.url)) {
      setMsg({ ok: false, text: "http(s):// 로 시작하는 링크를 입력하세요." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/knowledge-product-sales/${encodeURIComponent(slot.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ salesUrl: next.url || null, salesLabel: next.label || null }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error || `저장 실패 (HTTP ${res.status})`);
      setSaved(next);
      setUrl(next.url);
      setLabel(next.label);
      setMsg({ ok: true, text: clear ? "삭제됨" : "저장됨" });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "저장 실패" });
    } finally {
      setBusy(false);
    }
  }

  const dirty = url.trim() !== saved.url || label.trim() !== saved.label;

  return (
    <form
      className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      <div className="w-44">
        <div className="text-sm font-medium text-slate-900">{slot.name}</div>
        <div className="break-all text-xs text-slate-400">{slot.id}</div>
      </div>
      <input
        className={`${input} min-w-[14rem] flex-1`}
        aria-label={`${slot.name} 구매 링크`}
        placeholder="https://link.coupang.com/..."
        value={url}
        disabled={busy}
        onChange={(e) => setUrl(e.target.value)}
      />
      <input
        className={`${input} w-40`}
        aria-label={`${slot.name} 버튼 문구`}
        placeholder="버튼 문구 (선택)"
        value={label}
        disabled={busy}
        onChange={(e) => setLabel(e.target.value)}
      />
      <button
        type="submit"
        disabled={busy || !dirty || !url.trim()}
        className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
      >
        저장
      </button>
      <button
        type="button"
        disabled={busy || !saved.url}
        onClick={() => {
          if (window.confirm(`${slot.name} 링크를 삭제할까요?`)) void save(true);
        }}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 disabled:opacity-40"
      >
        삭제
      </button>
      {msg && (
        <span role="status" className={`text-xs ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>
          {msg.text}
        </span>
      )}
    </form>
  );
}

export default function AffiliateSlotEditor({ slots }: { slots: AffiliateSlot[] }) {
  const [group, setGroup] = useState<AffiliateSlot["group"]>("supply");
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const shown = slots.filter(
    (s) => s.group === group && (!query || `${s.name} ${s.id}`.toLowerCase().includes(query)),
  );
  const tabs = [
    ["supply", "준비물"],
    ["equipment", "장비"],
  ] as const;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tabs.map(([g, name]) => (
          <button
            key={g}
            type="button"
            aria-pressed={group === g}
            onClick={() => setGroup(g)}
            className={`rounded-lg border px-3 py-2 text-sm ${
              group === g ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {name} ({slots.filter((s) => s.group === g).length})
          </button>
        ))}
        <input
          className={input}
          aria-label="항목 검색"
          placeholder="이름 또는 ID 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="max-h-[36rem] overflow-auto rounded-xl border border-slate-200 bg-white">
        {shown.length === 0 && <p className="p-4 text-sm text-slate-500">항목이 없습니다.</p>}
        {slots.map((s) => (
          // 필터를 바꿔도 저장 상태가 유지되도록 숨기기만 한다
          <div key={s.id} hidden={!shown.includes(s)}>
            <SlotRow slot={s} />
          </div>
        ))}
      </div>
    </div>
  );
}
