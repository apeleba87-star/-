import { createServiceSupabase } from "@/lib/supabase-server";
import { listSourceProducts } from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";
import {
  upsertCatalogProduct,
  type ProductUpsertInput,
} from "@/lib/knowledge-hub/product-catalog";
import {
  findDuplicates,
  type CatalogLite,
  type DuplicateMatch,
} from "@/lib/knowledge-hub/product-intake/duplicates";
import {
  validateProductPayload,
  type IntakeProductPayload,
  type IntakeSource,
  type IntakeTaxonomySuggestions,
  type IntakeValidationError,
  type ParsedIntakeBody,
} from "@/lib/knowledge-hub/product-intake/validate";

export type IntakeStatus = "pending" | "approved" | "rejected";
export type IntakePublishStatus = "draft" | "active";

export type IntakeRow = {
  id: string;
  payload: IntakeProductPayload;
  sources: IntakeSource[];
  suggested_taxonomy: IntakeTaxonomySuggestions;
  extra: Record<string, unknown>;
  intake_status: IntakeStatus;
  submit_count: number;
  approved_status: IntakePublishStatus | null;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

const INTAKE_SELECT =
  "id, payload, sources, suggested_taxonomy, extra, intake_status, submit_count, approved_status, review_note, reviewed_by, reviewed_at, created_at, updated_at";

type DbError = { code?: string; message?: string } | null;

/** 마이그레이션(223) 미적용 — 테이블이 없다는 뜻의 오류 */
function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache/i.test(error.message ?? "")
  );
}

export type IntakeFailure = {
  ok: false;
  status: number;
  error: string;
  message?: string;
  errors?: IntakeValidationError[];
  conflicts?: DuplicateMatch[];
};

function dbFailure(error: DbError, fallback: string): IntakeFailure {
  if (isMissingTable(error)) {
    return {
      ok: false,
      status: 503,
      error: "intake_table_missing",
      message: "대기 테이블이 아직 없습니다. 마이그레이션 223을 적용해 주세요.",
    };
  }
  console.error("[product-intake]", fallback, error?.message);
  return { ok: false, status: 500, error: "server_error", message: fallback };
}

/** 공개 목록(삭제 포함)과 코드 시드를 합친 기존 제품. DB 조회 실패는 숨기지 않고 던진다. */
async function loadExistingCatalog(
  supabase: ReturnType<typeof createServiceSupabase>
): Promise<{ ok: true; items: CatalogLite[] } | { ok: false; error: DbError }> {
  const { data, error } = await supabase.from("cleaning_products").select("id, brand, name, aliases");
  if (error) return { ok: false, error };
  const byId = new Map<string, CatalogLite>();
  for (const p of listSourceProducts()) {
    byId.set(p.id, { id: p.id, brand: p.brand, name: p.name, aliases: p.aliases ?? [] });
  }
  for (const r of (data ?? []) as {
    id: string;
    brand: string;
    name: string;
    aliases: string[] | null;
  }[]) {
    byId.set(r.id, { id: r.id, brand: r.brand, name: r.name, aliases: r.aliases ?? [] });
  }
  return { ok: true, items: [...byId.values()] };
}

async function loadPendingIntake(
  supabase: ReturnType<typeof createServiceSupabase>
): Promise<{ ok: true; items: CatalogLite[] } | { ok: false; error: DbError }> {
  const { data, error } = await supabase
    .from("cleaning_product_intake")
    .select("id, payload")
    .eq("intake_status", "pending");
  if (error) return { ok: false, error };
  const items: CatalogLite[] = [];
  for (const r of (data ?? []) as { id: string; payload: Partial<IntakeProductPayload> }[]) {
    items.push({
      id: r.id,
      brand: r.payload?.brand ?? "",
      name: r.payload?.name ?? "",
      aliases: r.payload?.aliases ?? [],
    });
  }
  return { ok: true, items };
}

export type SubmitIntakeResult =
  | {
      ok: true;
      created: boolean;
      id: string;
      submit_count: number;
      possible_duplicates: DuplicateMatch[];
    }
  | IntakeFailure;

/**
 * 외부 제안을 대기함에 넣는다. 항상 pending.
 * - cleaning_products(삭제·시드 포함)에 같은 id → 409 product_id_exists
 * - 같은 브랜드에서 이름·별칭이 겹침 → 409 duplicate_product
 * - 이미 승인·반려된 id → 409 intake_already_reviewed
 * - 대기 중인 같은 id → 덮어쓰기 (200)
 */
export async function submitProductIntake(parsed: ParsedIntakeBody): Promise<SubmitIntakeResult> {
  const supabase = createServiceSupabase();
  const { payload } = parsed;

  const existing = await loadExistingCatalog(supabase);
  if (!existing.ok) return dbFailure(existing.error, "기존 제품 목록을 읽지 못했습니다.");

  if (existing.items.some((p) => p.id === payload.id)) {
    return {
      ok: false,
      status: 409,
      error: "product_id_exists",
      message: "이미 사이트에 있는 제품 id 입니다. 기존 제품은 이 API로 바꿀 수 없습니다.",
    };
  }

  const { data: current, error: currentError } = await supabase
    .from("cleaning_product_intake")
    .select("id, intake_status")
    .eq("id", payload.id)
    .maybeSingle();
  if (currentError) return dbFailure(currentError, "대기함을 읽지 못했습니다.");

  if (current && current.intake_status !== "pending") {
    return {
      ok: false,
      status: 409,
      error: "intake_already_reviewed",
      message: `이 id 는 이미 ${current.intake_status === "approved" ? "승인" : "반려"}되었습니다. 새 id 로 보내세요.`,
    };
  }

  const pending = await loadPendingIntake(supabase);
  if (!pending.ok) return dbFailure(pending.error, "대기함을 읽지 못했습니다.");

  const matches = findDuplicates(payload, [...existing.items, ...pending.items]);
  const hard = matches.filter((m) => m.level === "hard");
  if (hard.length) {
    return {
      ok: false,
      status: 409,
      error: "duplicate_product",
      message: "같은 브랜드에 이름·별칭이 겹치는 제품이 이미 있습니다.",
      conflicts: hard,
    };
  }
  const soft = matches.filter((m) => m.level === "soft");

  const now = new Date().toISOString();
  const record = {
    payload,
    sources: parsed.sources,
    suggested_taxonomy: parsed.suggested_taxonomy,
    extra: parsed.extra,
    updated_at: now,
  };

  if (current) {
    // 대기 중인 같은 id 덮어쓰기. 그 사이 승인·반려됐으면 0행이라 409.
    const { data: prev } = await supabase
      .from("cleaning_product_intake")
      .select("submit_count")
      .eq("id", payload.id)
      .maybeSingle();
    const nextCount = Number((prev as { submit_count?: number } | null)?.submit_count ?? 1) + 1;
    const { data: updated, error } = await supabase
      .from("cleaning_product_intake")
      .update({ ...record, submit_count: nextCount })
      .eq("id", payload.id)
      .eq("intake_status", "pending")
      .select("id");
    if (error) return dbFailure(error, "대기함 갱신에 실패했습니다.");
    if (!updated?.length) {
      return {
        ok: false,
        status: 409,
        error: "intake_already_reviewed",
        message: "전송 도중 이미 처리된 id 입니다.",
      };
    }
    return {
      ok: true,
      created: false,
      id: payload.id,
      submit_count: nextCount,
      possible_duplicates: soft,
    };
  }

  const { error: insertError } = await supabase
    .from("cleaning_product_intake")
    .insert({ id: payload.id, ...record, intake_status: "pending", submit_count: 1 });
  if (insertError) {
    if (insertError.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "intake_conflict",
        message: "같은 id 가 동시에 전송되었습니다. 잠시 후 다시 시도하세요.",
      };
    }
    return dbFailure(insertError, "대기함 저장에 실패했습니다.");
  }
  return { ok: true, created: true, id: payload.id, submit_count: 1, possible_duplicates: soft };
}

/** 관리자 화면용: 전체 대기함 + 중복 후보(soft/hard) 계산 */
export async function listProductIntake(): Promise<
  | { ok: true; rows: (IntakeRow & { duplicates: DuplicateMatch[] })[] }
  | { ok: false; status: number; error: string; message?: string }
> {
  const supabase = createServiceSupabase();
  const { data, error } = await supabase
    .from("cleaning_product_intake")
    .select(INTAKE_SELECT)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    const f = dbFailure(error, "대기함을 읽지 못했습니다.");
    return { ok: false, status: f.status, error: f.error, message: f.message };
  }
  const rows = (data ?? []) as IntakeRow[];

  const existing = await loadExistingCatalog(supabase);
  const catalog = existing.ok ? existing.items : [];
  const others = rows.map((r) => ({
    id: r.id,
    brand: r.payload?.brand ?? "",
    name: r.payload?.name ?? "",
    aliases: r.payload?.aliases ?? [],
  }));

  const withDup = rows.map((r) => {
    const pendingOthers = others.filter(
      (o) => o.id !== r.id && rows.find((x) => x.id === o.id)?.intake_status === "pending"
    );
    return {
      ...r,
      duplicates:
        r.intake_status === "pending"
          ? findDuplicates(
              {
                id: r.id,
                brand: r.payload?.brand ?? "",
                name: r.payload?.name ?? "",
                aliases: r.payload?.aliases ?? [],
              },
              [...catalog, ...pendingOthers]
            )
          : [],
    };
  });

  // 대기 먼저, 그다음 최신순
  withDup.sort((a, b) => {
    const pa = a.intake_status === "pending" ? 0 : 1;
    const pb = b.intake_status === "pending" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return b.created_at.localeCompare(a.created_at);
  });
  return { ok: true, rows: withDup };
}

function toUpsertInput(p: IntakeProductPayload, status: IntakePublishStatus): ProductUpsertInput {
  return {
    id: p.id,
    brand: p.brand,
    name: p.name,
    aliases: p.aliases,
    phType: p.ph_type,
    phApprox: p.ph_approx,
    summary: p.summary,
    mainUse: p.main_use,
    compatibleMaterialIds: p.compatible_material_ids,
    contaminantIds: p.contaminant_ids,
    forbiddenMaterialIds: p.forbidden_material_ids,
    materialsRaw: p.materials_raw,
    contaminantsRaw: p.contaminants_raw,
    forbiddenRaw: p.forbidden_raw,
    standardDilution: p.standard_dilution,
    strongDilution: p.strong_dilution,
    dwellTime: p.dwell_time,
    packSizes: p.pack_sizes,
    warnings: p.warnings,
    confidence: p.confidence,
    status,
    // 판매 링크는 인입 대상이 아니다 (운영자가 따로 등록)
    salesUrl: null,
    salesLabel: null,
  };
}

export type ApproveResult = { ok: true; id: string; status: IntakePublishStatus } | IntakeFailure;

/**
 * 승인: 대기 → approved 로 먼저 선점(이중 승인 방지) → upsertCatalogProduct 로 공개 DB에 추가.
 * 공개 상태는 호출한 사람이 draft/active 로 정한다. 실패하면 대기로 되돌린다.
 */
export async function approveProductIntake(
  id: string,
  publishStatus: IntakePublishStatus,
  userId: string,
  note?: string | null
): Promise<ApproveResult> {
  if (publishStatus !== "draft" && publishStatus !== "active") {
    return {
      ok: false,
      status: 400,
      error: "invalid_status",
      message: "공개 상태는 draft 또는 active 여야 합니다.",
    };
  }
  const supabase = createServiceSupabase();

  const { data: row, error: readError } = await supabase
    .from("cleaning_product_intake")
    .select("id, payload, intake_status")
    .eq("id", id)
    .maybeSingle();
  if (readError) return dbFailure(readError, "대기함을 읽지 못했습니다.");
  if (!row) return { ok: false, status: 404, error: "not_found", message: "대기 항목이 없습니다." };
  if (row.intake_status !== "pending") {
    return {
      ok: false,
      status: 409,
      error: "not_pending",
      message: "이미 처리된 항목입니다.",
    };
  }

  // 저장된 값을 다시 검증 (마스터가 바뀌었거나 DB가 직접 수정됐을 수 있다)
  const validated = validateProductPayload(row.payload);
  if (!validated.ok) {
    return {
      ok: false,
      status: 422,
      error: "payload_invalid",
      message: "저장된 내용이 현재 규칙에 맞지 않습니다.",
      errors: validated.errors,
    };
  }
  const payload = validated.value;
  if (payload.id !== id) {
    return { ok: false, status: 422, error: "payload_invalid", message: "id 가 일치하지 않습니다." };
  }

  const existing = await loadExistingCatalog(supabase);
  if (!existing.ok) return dbFailure(existing.error, "기존 제품 목록을 읽지 못했습니다.");
  if (existing.items.some((p) => p.id === id)) {
    return {
      ok: false,
      status: 409,
      error: "product_id_exists",
      message: "그 사이 같은 id 의 제품이 생겼습니다.",
    };
  }

  const now = new Date().toISOString();
  const { data: claimed, error: claimError } = await supabase
    .from("cleaning_product_intake")
    .update({
      intake_status: "approved",
      approved_status: publishStatus,
      review_note: note?.trim() || null,
      reviewed_by: userId,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", id)
    .eq("intake_status", "pending")
    .select("id");
  if (claimError) return dbFailure(claimError, "승인 처리에 실패했습니다.");
  if (!claimed?.length) {
    return { ok: false, status: 409, error: "not_pending", message: "이미 처리된 항목입니다." };
  }

  const result = await upsertCatalogProduct(toUpsertInput(payload, publishStatus), userId);
  if (!result.ok) {
    await supabase
      .from("cleaning_product_intake")
      .update({
        intake_status: "pending",
        approved_status: null,
        reviewed_by: null,
        reviewed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    return { ok: false, status: 500, error: "publish_failed", message: result.error };
  }
  return { ok: true, id: result.id, status: publishStatus };
}

export async function rejectProductIntake(
  id: string,
  userId: string,
  note?: string | null
): Promise<{ ok: true; id: string } | IntakeFailure> {
  const supabase = createServiceSupabase();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("cleaning_product_intake")
    .update({
      intake_status: "rejected",
      review_note: note?.trim() || null,
      reviewed_by: userId,
      reviewed_at: now,
      updated_at: now,
    })
    .eq("id", id)
    .eq("intake_status", "pending")
    .select("id");
  if (error) return dbFailure(error, "반려 처리에 실패했습니다.");
  if (!data?.length) {
    return { ok: false, status: 409, error: "not_pending", message: "이미 처리됐거나 없는 항목입니다." };
  }
  return { ok: true, id };
}
