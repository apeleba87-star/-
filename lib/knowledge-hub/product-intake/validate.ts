import {
  getContaminantById,
  getMaterialById,
} from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";

export const INTAKE_PH_TYPES = [
  "strong_acid",
  "acid",
  "neutral",
  "weak_alkaline",
  "alkaline",
  "strong_alkaline",
  "oxidizing",
  "unknown",
] as const;
export type IntakePhType = (typeof INTAKE_PH_TYPES)[number];

export const INTAKE_CONFIDENCES = ["high", "medium", "low"] as const;
export type IntakeConfidence = (typeof INTAKE_CONFIDENCES)[number];

export const INTAKE_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** 요청 본문 전체 상한 (문자 수) */
export const INTAKE_MAX_BODY_CHARS = 200_000;

const MAX_ID_LEN = 80;
const MAX_ARRAY_ITEMS = 50;
const MAX_ITEM_LEN = 300;
const MAX_WARNING_LEN = 600;
const MAX_EXTRA_JSON_CHARS = 20_000;
const MAX_EXTRA_DEPTH = 6;
const MAX_SOURCES = 20;
const MAX_SUGGESTIONS = 30;

/** 사이트가 소비하는 제품 필드 (공개 DB 컬럼과 같은 snake_case) */
export type IntakeProductPayload = {
  id: string;
  brand: string;
  name: string;
  aliases: string[];
  ph_type: IntakePhType;
  ph_approx: string | null;
  summary: string | null;
  main_use: string[];
  compatible_material_ids: string[];
  contaminant_ids: string[];
  forbidden_material_ids: string[];
  materials_raw: string[];
  contaminants_raw: string[];
  forbidden_raw: string[];
  standard_dilution: string | null;
  strong_dilution: string | null;
  dwell_time: string | null;
  pack_sizes: string[];
  warnings: string[];
  confidence: IntakeConfidence;
};

export type IntakeSource = {
  title: string;
  url: string | null;
  type: string | null;
};

export type TaxonomySuggestion = {
  name: string;
  id_candidate: string | null;
  note: string | null;
};

export type IntakeTaxonomySuggestions = {
  materials: TaxonomySuggestion[];
  contaminants: TaxonomySuggestion[];
};

export type IntakeValidationError = {
  field: string;
  code:
    | "required"
    | "invalid_type"
    | "invalid_value"
    | "too_long"
    | "too_many"
    | "unknown_id"
    | "conflicting_ids";
  message: string;
};

export type ParsedIntakeBody = {
  payload: IntakeProductPayload;
  sources: IntakeSource[];
  suggested_taxonomy: IntakeTaxonomySuggestions;
  extra: Record<string, unknown>;
  /** 알 수 없거나 사이트가 무시하는 최상위 필드 (예: status, sales_url) */
  ignored_fields: string[];
};

const PRODUCT_FIELDS = new Set([
  "id",
  "brand",
  "name",
  "aliases",
  "ph_type",
  "ph_approx",
  "summary",
  "main_use",
  "compatible_material_ids",
  "contaminant_ids",
  "forbidden_material_ids",
  "materials_raw",
  "contaminants_raw",
  "forbidden_raw",
  "standard_dilution",
  "strong_dilution",
  "dwell_time",
  "pack_sizes",
  "warnings",
  "confidence",
]);
const SIDE_FIELDS = new Set(["sources", "suggested_taxonomy", "extra"]);

/** Postgres jsonb 는 \u0000 을 저장하지 못한다. */
function cleanString(v: string): string {
  // eslint-disable-next-line no-control-regex
  return v.replace(/\u0000/g, "").trim();
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

class Collector {
  errors: IntakeValidationError[] = [];
  add(field: string, code: IntakeValidationError["code"], message: string) {
    this.errors.push({ field, code, message });
  }
}

function readRequiredString(
  c: Collector,
  raw: Record<string, unknown>,
  field: string,
  max: number
): string {
  const v = raw[field];
  if (v === undefined || v === null || v === "") {
    c.add(field, "required", `${field} 는 필수입니다.`);
    return "";
  }
  if (typeof v !== "string") {
    c.add(field, "invalid_type", `${field} 는 문자열이어야 합니다.`);
    return "";
  }
  const s = cleanString(v);
  if (!s) {
    c.add(field, "required", `${field} 는 필수입니다.`);
    return "";
  }
  if (s.length > max) {
    c.add(field, "too_long", `${field} 는 ${max}자 이하여야 합니다.`);
    return s.slice(0, max);
  }
  return s;
}

function readOptionalString(
  c: Collector,
  raw: Record<string, unknown>,
  field: string,
  max: number
): string | null {
  const v = raw[field];
  if (v === undefined || v === null) return null;
  if (typeof v !== "string") {
    c.add(field, "invalid_type", `${field} 는 문자열이거나 null 이어야 합니다.`);
    return null;
  }
  const s = cleanString(v);
  if (!s) return null;
  if (s.length > max) {
    c.add(field, "too_long", `${field} 는 ${max}자 이하여야 합니다.`);
    return s.slice(0, max);
  }
  return s;
}

function readStringArray(
  c: Collector,
  raw: Record<string, unknown>,
  field: string,
  itemMax = MAX_ITEM_LEN
): string[] {
  const v = raw[field];
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    c.add(field, "invalid_type", `${field} 는 문자열 배열이어야 합니다.`);
    return [];
  }
  if (v.length > MAX_ARRAY_ITEMS) {
    c.add(field, "too_many", `${field} 는 최대 ${MAX_ARRAY_ITEMS}개입니다.`);
  }
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < Math.min(v.length, MAX_ARRAY_ITEMS); i++) {
    const item = v[i];
    if (typeof item !== "string") {
      c.add(`${field}[${i}]`, "invalid_type", `${field}[${i}] 는 문자열이어야 합니다.`);
      continue;
    }
    const s = cleanString(item);
    if (!s) continue;
    if (s.length > itemMax) {
      c.add(`${field}[${i}]`, "too_long", `${field}[${i}] 는 ${itemMax}자 이하여야 합니다.`);
      continue;
    }
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(s);
  }
  return out;
}

function checkIds(
  c: Collector,
  field: string,
  ids: string[],
  exists: (id: string) => boolean
) {
  const unknown = ids.filter((id) => !exists(id));
  if (unknown.length) {
    c.add(
      field,
      "unknown_id",
      `마스터에 없는 ID: ${unknown.join(", ")} — suggested_taxonomy 로 제안하세요.`
    );
  }
}

/** 제품 필드만 검증·정규화. 승인 시 저장된 payload 재검증에도 쓴다. */
export function validateProductPayload(
  raw: unknown
): { ok: true; value: IntakeProductPayload } | { ok: false; errors: IntakeValidationError[] } {
  const c = new Collector();
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      errors: [{ field: "$", code: "invalid_type", message: "본문은 JSON 객체여야 합니다." }],
    };
  }

  const idRaw = readRequiredString(c, raw, "id", MAX_ID_LEN + 40);
  const id = idRaw.toLowerCase();
  if (id && (!INTAKE_ID_RE.test(id) || id.length > MAX_ID_LEN)) {
    c.add(
      "id",
      "invalid_value",
      `id 는 소문자·숫자·하이픈만, ${MAX_ID_LEN}자 이하 (예: brand-product).`
    );
  }

  const brand = readRequiredString(c, raw, "brand", 100);
  const name = readRequiredString(c, raw, "name", 200);

  let phType: IntakePhType = "unknown";
  if (raw.ph_type !== undefined && raw.ph_type !== null) {
    if (
      typeof raw.ph_type !== "string" ||
      !INTAKE_PH_TYPES.includes(raw.ph_type as IntakePhType)
    ) {
      c.add(
        "ph_type",
        "invalid_value",
        `ph_type 는 ${INTAKE_PH_TYPES.join(", ")} 중 하나여야 합니다.`
      );
    } else {
      phType = raw.ph_type as IntakePhType;
    }
  }

  let confidence: IntakeConfidence = "low";
  if (raw.confidence !== undefined && raw.confidence !== null) {
    if (
      typeof raw.confidence !== "string" ||
      !INTAKE_CONFIDENCES.includes(raw.confidence as IntakeConfidence)
    ) {
      c.add("confidence", "invalid_value", "confidence 는 high, medium, low 중 하나여야 합니다.");
    } else {
      confidence = raw.confidence as IntakeConfidence;
    }
  }

  const compatible = readStringArray(c, raw, "compatible_material_ids", 80);
  const forbidden = readStringArray(c, raw, "forbidden_material_ids", 80);
  const contaminants = readStringArray(c, raw, "contaminant_ids", 80);

  checkIds(c, "compatible_material_ids", compatible, (x) => Boolean(getMaterialById(x)));
  checkIds(c, "forbidden_material_ids", forbidden, (x) => Boolean(getMaterialById(x)));
  checkIds(c, "contaminant_ids", contaminants, (x) => Boolean(getContaminantById(x)));

  const overlap = compatible.filter((x) => forbidden.includes(x));
  if (overlap.length) {
    c.add(
      "forbidden_material_ids",
      "conflicting_ids",
      `적합 재질과 금지 재질에 같은 ID가 있습니다: ${overlap.join(", ")}`
    );
  }

  const value: IntakeProductPayload = {
    id,
    brand,
    name,
    aliases: readStringArray(c, raw, "aliases"),
    ph_type: phType,
    ph_approx: readOptionalString(c, raw, "ph_approx", 200),
    summary: readOptionalString(c, raw, "summary", 2000),
    main_use: readStringArray(c, raw, "main_use"),
    compatible_material_ids: compatible,
    contaminant_ids: contaminants,
    forbidden_material_ids: forbidden,
    materials_raw: readStringArray(c, raw, "materials_raw"),
    contaminants_raw: readStringArray(c, raw, "contaminants_raw"),
    forbidden_raw: readStringArray(c, raw, "forbidden_raw"),
    standard_dilution: readOptionalString(c, raw, "standard_dilution", 200),
    strong_dilution: readOptionalString(c, raw, "strong_dilution", 200),
    dwell_time: readOptionalString(c, raw, "dwell_time", 200),
    pack_sizes: readStringArray(c, raw, "pack_sizes"),
    warnings: readStringArray(c, raw, "warnings", MAX_WARNING_LEN),
    confidence,
  };

  if (c.errors.length) return { ok: false, errors: c.errors };
  return { ok: true, value };
}

function parseSources(c: Collector, raw: unknown): IntakeSource[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    c.add("sources", "invalid_type", "sources 는 배열이어야 합니다.");
    return [];
  }
  if (raw.length > MAX_SOURCES) {
    c.add("sources", "too_many", `sources 는 최대 ${MAX_SOURCES}개입니다.`);
  }
  const out: IntakeSource[] = [];
  for (let i = 0; i < Math.min(raw.length, MAX_SOURCES); i++) {
    const item = raw[i];
    const f = `sources[${i}]`;
    if (!isPlainObject(item)) {
      c.add(f, "invalid_type", `${f} 는 객체여야 합니다.`);
      continue;
    }
    let title = "";
    if (typeof item.title !== "string" || !cleanString(item.title)) {
      c.add(`${f}.title`, "required", `${f}.title 는 필수 문자열입니다.`);
    } else {
      title = cleanString(item.title);
      if (title.length > 200) {
        c.add(`${f}.title`, "too_long", `${f}.title 는 200자 이하여야 합니다.`);
        title = title.slice(0, 200);
      }
    }
    const type = readOptionalString(c, item, "type", 30);
    let url: string | null = null;
    if (item.url !== undefined && item.url !== null && item.url !== "") {
      if (typeof item.url !== "string") {
        c.add(`${f}.url`, "invalid_type", `${f}.url 는 문자열이어야 합니다.`);
      } else {
        const u = cleanString(item.url);
        let ok = false;
        try {
          const parsed = new URL(u);
          ok = parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          ok = false;
        }
        if (!ok || u.length > 500) {
          c.add(`${f}.url`, "invalid_value", `${f}.url 는 500자 이하의 http(s) 주소여야 합니다.`);
        } else {
          url = u;
        }
      }
    }
    if (title) out.push({ title, url, type });
  }
  return out;
}

function parseSuggestionList(c: Collector, field: string, raw: unknown): TaxonomySuggestion[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    c.add(field, "invalid_type", `${field} 는 배열이어야 합니다.`);
    return [];
  }
  if (raw.length > MAX_SUGGESTIONS) {
    c.add(field, "too_many", `${field} 는 최대 ${MAX_SUGGESTIONS}개입니다.`);
  }
  const out: TaxonomySuggestion[] = [];
  for (let i = 0; i < Math.min(raw.length, MAX_SUGGESTIONS); i++) {
    const item = raw[i];
    const f = `${field}[${i}]`;
    if (typeof item === "string") {
      const name = cleanString(item);
      if (name) out.push({ name: name.slice(0, 100), id_candidate: null, note: null });
      continue;
    }
    if (!isPlainObject(item)) {
      c.add(f, "invalid_type", `${f} 는 문자열이거나 객체여야 합니다.`);
      continue;
    }
    let name = "";
    if (typeof item.name !== "string" || !cleanString(item.name)) {
      c.add(`${f}.name`, "required", `${f}.name 는 필수 문자열입니다.`);
    } else {
      name = cleanString(item.name);
      if (name.length > 100) {
        c.add(`${f}.name`, "too_long", `${f}.name 는 100자 이하여야 합니다.`);
        name = name.slice(0, 100);
      }
    }
    const idCandidate = readOptionalString(c, item, "id_candidate", MAX_ID_LEN);
    const note = readOptionalString(c, item, "note", 300);
    if (name) out.push({ name, id_candidate: idCandidate, note });
  }
  return out;
}

function parseSuggestedTaxonomy(c: Collector, raw: unknown): IntakeTaxonomySuggestions {
  if (raw === undefined || raw === null) return { materials: [], contaminants: [] };
  if (!isPlainObject(raw)) {
    c.add("suggested_taxonomy", "invalid_type", "suggested_taxonomy 는 객체여야 합니다.");
    return { materials: [], contaminants: [] };
  }
  return {
    materials: parseSuggestionList(c, "suggested_taxonomy.materials", raw.materials),
    contaminants: parseSuggestionList(c, "suggested_taxonomy.contaminants", raw.contaminants),
  };
}

function sanitizeJson(value: unknown, depth: number, c: Collector): unknown {
  if (depth > MAX_EXTRA_DEPTH) {
    c.add("extra", "too_long", `extra 중첩 깊이는 최대 ${MAX_EXTRA_DEPTH}단계입니다.`);
    return null;
  }
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") return cleanString(value);
  if (Array.isArray(value)) return value.map((x) => sanitizeJson(x, depth + 1, c));
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[cleanString(k)] = sanitizeJson(v, depth + 1, c);
    }
    return out;
  }
  return null;
}

function parseExtra(c: Collector, raw: unknown): Record<string, unknown> {
  if (raw === undefined || raw === null) return {};
  if (!isPlainObject(raw)) {
    c.add("extra", "invalid_type", "extra 는 객체여야 합니다.");
    return {};
  }
  const cleaned = sanitizeJson(raw, 0, c);
  if (!isPlainObject(cleaned)) return {};
  if (JSON.stringify(cleaned).length > MAX_EXTRA_JSON_CHARS) {
    c.add("extra", "too_long", `extra 는 JSON ${MAX_EXTRA_JSON_CHARS}자 이하여야 합니다.`);
    return {};
  }
  return cleaned;
}

/** 인입 API 요청 본문 전체 검증. status 등 사이트가 정하는 값은 받지 않고 무시한다. */
export function validateIntakeBody(
  raw: unknown
): { ok: true; value: ParsedIntakeBody } | { ok: false; errors: IntakeValidationError[] } {
  if (!isPlainObject(raw)) {
    return {
      ok: false,
      errors: [{ field: "$", code: "invalid_type", message: "본문은 JSON 객체여야 합니다." }],
    };
  }

  const product = validateProductPayload(raw);
  const c = new Collector();
  if (!product.ok) c.errors.push(...product.errors);

  const sources = parseSources(c, raw.sources);
  const suggested = parseSuggestedTaxonomy(c, raw.suggested_taxonomy);
  const extra = parseExtra(c, raw.extra);

  const ignored = Object.keys(raw).filter((k) => !PRODUCT_FIELDS.has(k) && !SIDE_FIELDS.has(k));

  if (c.errors.length || !product.ok) {
    return { ok: false, errors: c.errors };
  }
  return {
    ok: true,
    value: {
      payload: product.value,
      sources,
      suggested_taxonomy: suggested,
      extra,
      ignored_fields: ignored,
    },
  };
}
