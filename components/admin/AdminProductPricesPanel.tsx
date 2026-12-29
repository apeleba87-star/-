"use client";

import { useMemo, useState } from "react";
import type { ProductPriceInput, ProductPriceSnapshot } from "@/lib/knowledge-hub/product-prices";

type ProductOpt = { id: string; brand: string; name: string };

type Props = {
  products: ProductOpt[];
  snapshots: ProductPriceSnapshot[];
  missingTable: boolean;
  loadError: string | null;
};

function formatWon(value: number): string {
  return `${value.toLocaleString("ko-KR")}원`;
}

export default function AdminProductPricesPanel({ products, snapshots, missingTable, loadError }: Props) {
  const [rows, setRows] = useState(snapshots);
  const [query, setQuery] = useState("");
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<ProductPriceInput[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({
    productId: products[0]?.id ?? "",
    packLabel: "",
    volumeMl: "",
    priceKrw: "",
    listingId: "",
    salesUrl: "",
    seller: "smartstore",
    pricedAt: "",
    source: "admin",
    note: "",
  });

  const productName = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, `${p.brand} ${p.name}`]));
    return (id: string) => map.get(id) ?? id;
  }, [products]);

  const visible = rows.filter((row) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      row.product_id.toLowerCase().includes(q) ||
      productName(row.product_id).toLowerCase().includes(q) ||
      row.pack_label.toLowerCase().includes(q)
    );
  });

  async function refresh() {
    const res = await fetch("/api/admin/knowledge-product-prices");
    const json = (await res.json()) as { ok: boolean; rows?: ProductPriceSnapshot[]; error?: string };
    if (!json.ok || !json.rows) {
      setMessage(json.error ?? "목록을 다시 불러오지 못했습니다.");
      return;
    }
    setRows(json.rows);
  }

  async function saveItems(items: ProductPriceInput[]) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/knowledge-product-prices", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const json = (await res.json()) as { ok: boolean; saved?: number; unchanged?: number; error?: string };
      if (!json.ok) {
        setMessage(json.error ?? "저장하지 못했습니다.");
        return;
      }
      setMessage(`저장 ${json.saved ?? 0}건, 변경 없음 ${json.unchanged ?? 0}건. 공개 화면에는 아직 보이지 않습니다.`);
      setPreview(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function previewCsv() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/knowledge-product-prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv }),
      });
      const json = (await res.json()) as { ok: boolean; rows?: ProductPriceInput[]; error?: string };
      if (!json.ok || !json.rows) {
        setPreview(null);
        setMessage(json.error ?? "CSV를 확인하지 못했습니다.");
        return;
      }
      setPreview(json.rows);
      setMessage(`${json.rows.length}건을 확인했습니다. 저장하기 전에는 반영되지 않습니다.`);
    } finally {
      setBusy(false);
    }
  }

  if (missingTable) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        마이그레이션 224_cleaning_product_price_snapshots.sql 을 적용하면 용량별 판매가를 저장할 수 있습니다.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {loadError ? <p className="text-sm text-rose-700">{loadError}</p> : null}
      {message ? <p className="text-sm text-slate-700">{message}</p> : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-bold text-slate-900">판매가 추가·수정</h2>
        <p className="mt-1 text-sm text-slate-600">
          가격이 바뀌면 이전 행은 기록으로 남고, 새 조사일 행이 현재가가 됩니다. 공개 페이지에는 표시하지 않습니다.
        </p>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <select
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            value={draft.productId}
            onChange={(e) => setDraft((prev) => ({ ...prev, productId: e.target.value }))}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.brand} {p.name}
              </option>
            ))}
          </select>
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="용량 표기 예: 1L"
            value={draft.packLabel}
            onChange={(e) => setDraft((prev) => ({ ...prev, packLabel: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="ml (비우면 표기에서만 계산)"
            value={draft.volumeMl}
            onChange={(e) => setDraft((prev) => ({ ...prev, volumeMl: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="판매가(원)"
            value={draft.priceKrw}
            onChange={(e) => setDraft((prev) => ({ ...prev, priceKrw: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="조사일 YYYY-MM-DD"
            value={draft.pricedAt}
            onChange={(e) => setDraft((prev) => ({ ...prev, pricedAt: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="출처"
            value={draft.source}
            onChange={(e) => setDraft((prev) => ({ ...prev, source: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="리스팅 번호"
            value={draft.listingId}
            onChange={(e) => setDraft((prev) => ({ ...prev, listingId: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="확인된 판매 URL (없으면 비움)"
            value={draft.salesUrl}
            onChange={(e) => setDraft((prev) => ({ ...prev, salesUrl: e.target.value }))}
          />
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            placeholder="메모"
            value={draft.note}
            onChange={(e) => setDraft((prev) => ({ ...prev, note: e.target.value }))}
          />
        </div>
        <button
          type="button"
          disabled={busy}
          className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          onClick={() =>
            saveItems([
              {
                productId: draft.productId,
                packLabel: draft.packLabel,
                volumeMl: draft.volumeMl ? Number(draft.volumeMl) : null,
                priceKrw: Number(draft.priceKrw),
                listingId: draft.listingId || null,
                salesUrl: draft.salesUrl || null,
                seller: draft.seller,
                pricedAt: draft.pricedAt,
                source: draft.source,
                note: draft.note || null,
              },
            ])
          }
        >
          현재가로 저장
        </button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="font-bold text-slate-900">CSV 미리보기 후 저장</h2>
        <p className="mt-1 text-sm text-slate-600">
          열: product_id, pack_label, volume_ml, price_krw, listing_id, sales_url, seller, priced_at, source, note, comparable
        </p>
        <textarea
          className="mt-3 min-h-32 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs"
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder="product_id,pack_label,volume_ml,price_krw,listing_id,sales_url,seller,priced_at,source,note,comparable"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-slate-800 ring-1 ring-slate-200 disabled:opacity-50"
            onClick={previewCsv}
          >
            미리보기
          </button>
          <button
            type="button"
            disabled={busy || !preview}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            onClick={() => preview && saveItems(preview)}
          >
            확인한 내용 저장
          </button>
        </div>
        {preview ? (
          <ul className="mt-3 space-y-1 text-sm text-slate-700">
            {preview.map((row, index) => (
              <li key={`${row.productId}-${row.packLabel}-${index}`}>
                {productName(row.productId)} · {row.packLabel} · {formatWon(row.priceKrw)} · {row.pricedAt} · {row.source}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <h2 className="font-bold text-slate-900">현재 판매가 {rows.length}건</h2>
          <input
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            placeholder="제품·용량 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="px-4 py-2 font-medium">제품</th>
                <th className="px-4 py-2 font-medium">용량</th>
                <th className="px-4 py-2 font-medium">판매가</th>
                <th className="px-4 py-2 font-medium">조사일</th>
                <th className="px-4 py-2 font-medium">출처</th>
                <th className="px-4 py-2 font-medium">비교</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-2">
                    <div className="font-semibold text-slate-900">{productName(row.product_id)}</div>
                    <div className="text-xs text-slate-500">{row.product_id}</div>
                  </td>
                  <td className="px-4 py-2">
                    {row.pack_label}
                    {row.volume_ml ? <div className="text-xs text-slate-500">{row.volume_ml.toLocaleString("ko-KR")}ml</div> : null}
                  </td>
                  <td className="px-4 py-2 font-semibold">{formatWon(row.price_krw)}</td>
                  <td className="px-4 py-2">{row.priced_at}</td>
                  <td className="px-4 py-2">
                    {row.source}
                    {row.note ? <div className="text-xs text-slate-500">{row.note}</div> : null}
                  </td>
                  <td className="px-4 py-2">{row.comparable ? "가능" : "제외"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
