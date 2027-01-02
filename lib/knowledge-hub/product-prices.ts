import { createServiceSupabase } from "@/lib/supabase-server";
import { parseTotalVolumeMl } from "@/lib/compare/cost";

export type ProductPriceSnapshot = {
  id: string;
  product_id: string;
  pack_label: string;
  volume_ml: number | null;
  price_krw: number;
  listing_id: string | null;
  sales_url: string | null;
  seller: string;
  priced_at: string;
  source: string;
  note: string | null;
  comparable: boolean;
  is_current: boolean;
  created_at: string;
  superseded_at: string | null;
};

export type ProductPriceInput = {
  productId: string;
  packLabel: string;
  volumeMl?: number | null;
  priceKrw: number;
  listingId?: string | null;
  salesUrl?: string | null;
  seller?: string | null;
  pricedAt: string;
  source: string;
  note?: string | null;
  comparable?: boolean | null;
};

const SNAPSHOT_SELECT =
  "id, product_id, pack_label, volume_ml, price_krw, listing_id, sales_url, seller, priced_at, source, note, comparable, is_current, created_at, superseded_at";

export function parsePackVolumeMl(packLabel: string | null | undefined): number | null {
  if (!packLabel) return null;
  const text = packLabel.replace(/\s+/g, "").toLowerCase();
  if (/[×x*]/.test(text)) return parseTotalVolumeMl(text);
  const ml = text.match(/^(\d+(?:\.\d+)?)ml$/);
  if (ml) return Number(ml[1]);
  const liter = text.match(/^(\d+(?:\.\d+)?)l$/);
  if (liter) return Math.round(Number(liter[1]) * 1000);
  return null;
}

export function isMissingPriceSnapshotTable(message: string | undefined): boolean {
  if (!message) return false;
  return (
    message.includes("cleaning_product_price_snapshots") &&
    (message.includes("does not exist") || message.includes("schema cache") || message.includes("Could not find"))
  );
}

function normalizeInput(input: ProductPriceInput): { ok: true; row: ProductPriceInput } | { ok: false; error: string } {
  const productId = input.productId?.trim() ?? "";
  const packLabel = input.packLabel?.trim() ?? "";
  const pricedAt = input.pricedAt?.trim() ?? "";
  const source = input.source?.trim() ?? "";
  const seller = input.seller?.trim() || "smartstore";
  const listingId = input.listingId?.trim() || null;
  const salesUrl = input.salesUrl?.trim() || null;
  const note = input.note?.trim() || null;
  const priceKrw = Number(input.priceKrw);
  const volumeProvided =
    input.volumeMl === null || input.volumeMl === undefined ? null : Number(input.volumeMl);
  const volumeMl = volumeProvided == null || Number.isNaN(volumeProvided) ? parsePackVolumeMl(packLabel) : volumeProvided;

  if (!productId) return { ok: false, error: "제품 ID가 없습니다." };
  if (!packLabel) return { ok: false, error: "용량 표기가 없습니다." };
  if (!Number.isInteger(priceKrw) || priceKrw <= 0) return { ok: false, error: "판매가는 1원 이상 정수여야 합니다." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pricedAt)) return { ok: false, error: "조사일은 YYYY-MM-DD 형식이어야 합니다." };
  if (!source) return { ok: false, error: "가격 출처가 없습니다." };
  if (volumeMl != null && (!Number.isFinite(volumeMl) || volumeMl <= 0)) {
    return { ok: false, error: "용량(ml)은 비우거나 0보다 커야 합니다." };
  }
  if (salesUrl && !/^https?:\/\//i.test(salesUrl)) {
    return { ok: false, error: "판매 링크는 http(s):// 로 시작해야 합니다." };
  }

  const comparable =
    input.comparable == null ? volumeMl != null : Boolean(input.comparable) && volumeMl != null;

  return {
    ok: true,
    row: {
      productId,
      packLabel,
      volumeMl: volumeMl == null ? null : Math.round(volumeMl),
      priceKrw,
      listingId,
      salesUrl,
      seller,
      pricedAt,
      source,
      note,
      comparable,
    },
  };
}

export function previewProductPriceRows(
  inputs: ProductPriceInput[],
  knownIds: Set<string>
): { ok: true; rows: ProductPriceInput[] } | { ok: false; error: string; errors: { index: number; error: string }[] } {
  const errors: { index: number; error: string }[] = [];
  const rows: ProductPriceInput[] = [];
  inputs.forEach((input, index) => {
    const normalized = normalizeInput(input);
    if (!normalized.ok) {
      errors.push({ index, error: normalized.error });
      return;
    }
    if (!knownIds.has(normalized.row.productId)) {
      errors.push({ index, error: `알 수 없는 제품 ID: ${normalized.row.productId}` });
      return;
    }
    rows.push(normalized.row);
  });
  if (errors.length) {
    return { ok: false, error: `${errors.length}건을 저장할 수 없습니다.`, errors };
  }
  return { ok: true, rows };
}

export function parseProductPriceCsv(csv: string): { ok: true; rows: ProductPriceInput[] } | { ok: false; error: string } {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return { ok: false, error: "헤더와 데이터 행이 있는 CSV가 필요합니다." };

  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const required = ["product_id", "pack_label", "price_krw", "priced_at", "source"];
  const missing = required.filter((key) => !headers.includes(key));
  if (missing.length) return { ok: false, error: `CSV 열이 없습니다: ${missing.join(", ")}` };

  const rows: ProductPriceInput[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line);
    const get = (key: string) => {
      const idx = headers.indexOf(key);
      return idx >= 0 ? (cells[idx] ?? "").trim() : "";
    };
    const volumeRaw = get("volume_ml");
    const comparableRaw = get("comparable");
    rows.push({
      productId: get("product_id"),
      packLabel: get("pack_label"),
      volumeMl: volumeRaw ? Number(volumeRaw) : null,
      priceKrw: Number(get("price_krw").replace(/,/g, "")),
      listingId: get("listing_id") || null,
      salesUrl: get("sales_url") || null,
      seller: get("seller") || "smartstore",
      pricedAt: get("priced_at"),
      source: get("source"),
      note: get("note") || null,
      comparable: comparableRaw ? /^(1|true|yes|y)$/i.test(comparableRaw) : null,
    });
  }
  return { ok: true, rows };
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
      continue;
    }
    if (ch === ",") {
      cells.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current);
  return cells;
}

export async function loadCurrentProductPriceSnapshots(): Promise<
  { ok: true; rows: ProductPriceSnapshot[]; missingTable: false } | { ok: false; rows: []; missingTable: boolean; error: string }
> {
  try {
    const supabase = createServiceSupabase();
    const { data, error } = await supabase
      .from("cleaning_product_price_snapshots")
      .select(SNAPSHOT_SELECT)
      .eq("is_current", true)
      .order("product_id")
      .order("pack_label");
    if (error) {
      return {
        ok: false,
        rows: [],
        missingTable: isMissingPriceSnapshotTable(error.message),
        error: error.message,
      };
    }
    return { ok: true, rows: (data ?? []) as ProductPriceSnapshot[], missingTable: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : "판매가 스냅샷을 불러오지 못했습니다.";
    return { ok: false, rows: [], missingTable: isMissingPriceSnapshotTable(message), error: message };
  }
}

function sameSnapshot(current: ProductPriceSnapshot, next: ProductPriceInput): boolean {
  return (
    current.pack_label === next.packLabel &&
    current.volume_ml === (next.volumeMl ?? null) &&
    current.price_krw === next.priceKrw &&
    (current.listing_id ?? null) === (next.listingId ?? null) &&
    (current.sales_url ?? null) === (next.salesUrl ?? null) &&
    current.seller === (next.seller || "smartstore") &&
    current.priced_at === next.pricedAt &&
    current.source === next.source &&
    (current.note ?? null) === (next.note ?? null) &&
    current.comparable === Boolean(next.comparable)
  );
}

export async function saveProductPriceSnapshots(
  inputs: ProductPriceInput[],
  userId: string
): Promise<{ ok: true; saved: number; unchanged: number } | { ok: false; error: string }> {
  const supabase = createServiceSupabase();
  let saved = 0;
  let unchanged = 0;

  for (const input of inputs) {
    const normalized = normalizeInput(input);
    if (!normalized.ok) return { ok: false, error: normalized.error };
    const row = normalized.row;

    let query = supabase
      .from("cleaning_product_price_snapshots")
      .select(SNAPSHOT_SELECT)
      .eq("is_current", true)
      .eq("product_id", row.productId);

    if (row.listingId) query = query.eq("listing_id", row.listingId);
    else query = query.eq("pack_label", row.packLabel).eq("seller", row.seller || "smartstore").is("listing_id", null);

    const { data: currentRows, error: currentError } = await query.limit(1);
    if (currentError) {
      return {
        ok: false,
        error: isMissingPriceSnapshotTable(currentError.message)
          ? "마이그레이션 224_cleaning_product_price_snapshots.sql 을 먼저 적용해야 합니다."
          : currentError.message,
      };
    }

    const current = (currentRows?.[0] ?? null) as ProductPriceSnapshot | null;
    if (current && sameSnapshot(current, row)) {
      unchanged += 1;
      continue;
    }

    if (current) {
      const { error: retireError } = await supabase
        .from("cleaning_product_price_snapshots")
        .update({ is_current: false, superseded_at: new Date().toISOString() })
        .eq("id", current.id);
      if (retireError) return { ok: false, error: retireError.message };
    }

    const { error: insertError } = await supabase.from("cleaning_product_price_snapshots").insert({
      product_id: row.productId,
      pack_label: row.packLabel,
      volume_ml: row.volumeMl ?? null,
      price_krw: row.priceKrw,
      listing_id: row.listingId ?? null,
      sales_url: row.salesUrl ?? null,
      seller: row.seller || "smartstore",
      priced_at: row.pricedAt,
      source: row.source,
      note: row.note ?? null,
      comparable: Boolean(row.comparable),
      is_current: true,
      created_by: userId,
    });
    if (insertError) return { ok: false, error: insertError.message };
    saved += 1;
  }

  return { ok: true, saved, unchanged };
}
