import { NextRequest, NextResponse } from "next/server";
import { isProductIngestConfigured, verifyProductIngestSecret } from "@/lib/knowledge-hub/product-intake/ingest-auth";
import { submitProductIntake } from "@/lib/knowledge-hub/product-intake/store";
import {
  INTAKE_MAX_BODY_CHARS,
  validateIntakeBody,
} from "@/lib/knowledge-hub/product-intake/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 외부 프로그램(Content OS) → 제품 인입 대기함.
 * 공개 제품 테이블(cleaning_products)에는 쓰지 않는다. 관리자가 /admin/product-intake 에서 승인해야 공개된다.
 *
 * Auth: Authorization: Bearer PRODUCT_INGEST_SECRET 또는 x-ingest-secret
 * Body JSON: id, brand, name, aliases?, ph_type?, ph_approx?, summary?, main_use?,
 *   compatible_material_ids?, contaminant_ids?, forbidden_material_ids?,
 *   materials_raw?, contaminants_raw?, forbidden_raw?,
 *   standard_dilution?, strong_dilution?, dwell_time?, pack_sizes?, warnings?, confidence?,
 *   sources?, suggested_taxonomy?, extra?
 * status·sales_url 등 사이트가 정하는 값은 무시된다 (응답 ignored_fields).
 *
 * 201 새로 대기 등록 / 200 대기 중인 같은 id 덮어쓰기
 * 400 invalid_json_body / 401 unauthorized / 413 payload_too_large
 * 409 product_id_exists | duplicate_product | intake_already_reviewed | intake_conflict
 * 422 validation_failed / 503 intake_table_missing / 500 server_error
 */
export async function POST(req: NextRequest) {
  if (!verifyProductIngestSecret(req)) {
    if (!isProductIngestConfigured()) {
      console.warn("[ingest/products] PRODUCT_INGEST_SECRET 이 없거나 32자 미만입니다.");
    }
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > INTAKE_MAX_BODY_CHARS * 4) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  let text: string;
  try {
    text = await req.text();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json_body" }, { status: 400 });
  }
  if (text.length > INTAKE_MAX_BODY_CHARS) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json_body" }, { status: 400 });
  }

  const parsed = validateIntakeBody(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, error: "validation_failed", errors: parsed.errors },
      { status: 422 }
    );
  }

  let result;
  try {
    result = await submitProductIntake(parsed.value);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
      return NextResponse.json({ ok: false, error: "server_misconfigured" }, { status: 500 });
    }
    console.error("[ingest/products]", message);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: result.error,
        message: result.message,
        errors: result.errors,
        conflicts: result.conflicts,
      },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.id,
      created: result.created,
      intake_status: "pending",
      submit_count: result.submit_count,
      possible_duplicates: result.possible_duplicates.map((d) => ({
        id: d.id,
        brand: d.brand,
        name: d.name,
      })),
      ignored_fields: parsed.value.ignored_fields,
    },
    { status: result.created ? 201 : 200 }
  );
}
