import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  KNOWLEDGE_MEDIA_ALLOWED_MIME,
  KNOWLEDGE_MEDIA_BUCKET,
  KNOWLEDGE_MEDIA_MAX_BYTES,
  type KnowledgeMediaEntityType,
  type KnowledgeMediaRole,
} from "@/lib/knowledge-hub/media/constants";
import { makeKnowledgeMediaVariants } from "@/lib/knowledge-hub/media/process-image";
import { KNOWLEDGE_MEDIA_CACHE_TAG } from "@/lib/knowledge-hub/media/media-store";
import { PRODUCT_CATALOG_CACHE_TAG } from "@/lib/knowledge-hub/product-catalog";

const ENTITY_TYPES = new Set<KnowledgeMediaEntityType>([
  "product",
  "equipment",
  "edu_blog",
  "guide",
  "practice_blog",
]);

const ROLES = new Set<KnowledgeMediaRole>(["cover", "gallery", "inline", "before", "after"]);

export type UploadKnowledgeMediaInput = {
  entityType: KnowledgeMediaEntityType;
  entityId: string;
  role?: KnowledgeMediaRole;
  alt?: string | null;
  file: File | Blob;
  fileName?: string;
  mimeType?: string;
  createdBy?: string | null;
};

export type UploadKnowledgeMediaOk = {
  ok: true;
  url: string;
  thumb_url: string;
  media: { id: string; url: string; thumb_url: string; alt: string | null; width: number; height: number } | null;
  meta_saved: boolean;
};

export type UploadKnowledgeMediaErr = {
  ok: false;
  error: string;
  status: number;
};

export type UploadKnowledgeMediaResult = UploadKnowledgeMediaOk | UploadKnowledgeMediaErr;

function slugifyEntityId(id: string): string {
  return id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function defaultAlt(entityType: KnowledgeMediaEntityType, entityId: string): string {
  if (entityType === "product") return `${entityId} 세정 제품`;
  if (entityType === "equipment") return `${entityId} 청소장비`;
  if (entityType === "edu_blog") return "청소지식 이미지";
  if (entityType === "practice_blog") return "청소업 실무 이미지";
  return entityId;
}

function revalidateAfterUpload(entityType: KnowledgeMediaEntityType, entityId: string) {
  revalidateTag(KNOWLEDGE_MEDIA_CACHE_TAG, { expire: 0 });
  if (entityType === "product") {
    revalidateTag(PRODUCT_CATALOG_CACHE_TAG, { expire: 0 });
    revalidatePath("/products");
    revalidatePath(`/products/${encodeURIComponent(entityId)}`);
    revalidatePath("/admin/knowledge-hub");
  }
  if (entityType === "equipment") {
    revalidatePath("/equipment");
    revalidatePath(`/equipment/${encodeURIComponent(entityId)}`);
    revalidatePath("/admin/equipment");
  }
  if (entityType === "edu_blog") {
    revalidatePath("/blog");
    revalidatePath("/admin/blog");
  }
  if (entityType === "practice_blog") {
    revalidatePath("/practice");
    revalidatePath("/admin/practice");
  }
}

/** Storage 업로드 + knowledge_media 메타(가능하면). admin·ingest 공용. */
export async function uploadKnowledgeMedia(
  supabase: SupabaseClient,
  input: UploadKnowledgeMediaInput
): Promise<UploadKnowledgeMediaResult> {
  const entityType = input.entityType;
  const entityId = input.entityId.trim();
  const role = (input.role ?? "cover") as KnowledgeMediaRole;
  const alt = input.alt?.trim() || null;

  if (!ENTITY_TYPES.has(entityType)) {
    return { ok: false, error: "entity_type이 올바르지 않습니다.", status: 400 };
  }
  if (!entityId) {
    return { ok: false, error: "entity_id가 필요합니다.", status: 400 };
  }
  if (!ROLES.has(role)) {
    return { ok: false, error: "role이 올바르지 않습니다.", status: 400 };
  }

  const size = "size" in input.file ? Number(input.file.size) : 0;
  if (!size) {
    return { ok: false, error: "이미지 파일을 선택해 주세요.", status: 400 };
  }
  if (size > KNOWLEDGE_MEDIA_MAX_BYTES) {
    return { ok: false, error: "파일이 너무 큽니다. (최대 8MB)", status: 400 };
  }

  const mime =
    (input.mimeType || ("type" in input.file ? String(input.file.type) : "") || "application/octet-stream").trim();
  if (!KNOWLEDGE_MEDIA_ALLOWED_MIME.has(mime)) {
    return { ok: false, error: "JPEG·PNG·WebP·GIF만 가능합니다.", status: 400 };
  }

  const buffer = Buffer.from(await input.file.arrayBuffer());
  let display: Buffer;
  let thumb: Buffer;
  let width: number;
  let height: number;
  try {
    ({ display, thumb, width, height } = await makeKnowledgeMediaVariants(buffer));
  } catch {
    return { ok: false, error: "이미지 변환에 실패했습니다.", status: 400 };
  }

  const safeId = slugifyEntityId(entityId) || "item";
  const stamp = crypto.randomBytes(4).toString("hex");
  const basePath = `${entityType}/${safeId}/${Date.now()}-${stamp}`;
  const displayPath = `${basePath}-d.webp`;
  const thumbPath = `${basePath}-t.webp`;

  const upDisplay = await supabase.storage.from(KNOWLEDGE_MEDIA_BUCKET).upload(displayPath, display, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (upDisplay.error) {
    return { ok: false, error: upDisplay.error.message, status: 500 };
  }
  const upThumb = await supabase.storage.from(KNOWLEDGE_MEDIA_BUCKET).upload(thumbPath, thumb, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (upThumb.error) {
    return { ok: false, error: upThumb.error.message, status: 500 };
  }

  const { data: displayUrl } = supabase.storage.from(KNOWLEDGE_MEDIA_BUCKET).getPublicUrl(displayPath);
  const { data: thumbUrl } = supabase.storage.from(KNOWLEDGE_MEDIA_BUCKET).getPublicUrl(thumbPath);

  const seoAlt = alt || defaultAlt(entityType, entityId);

  if (role === "cover" || role === "before" || role === "after") {
    await supabase
      .from("knowledge_media")
      .delete()
      .eq("entity_type", entityType)
      .eq("entity_id", entityId)
      .eq("role", role);
  }

  const insertPayload: Record<string, unknown> = {
    entity_type: entityType,
    entity_id: entityId,
    role,
    url: displayUrl.publicUrl,
    thumb_url: thumbUrl.publicUrl,
    alt: seoAlt,
    width,
    height,
    created_by: input.createdBy ?? null,
    updated_at: new Date().toISOString(),
  };
  if (role === "before" || role === "after") {
    insertPayload.focal_x = 50;
    insertPayload.focal_y = 50;
  }

  const { data: row, error: insertError } = await supabase
    .from("knowledge_media")
    .insert(insertPayload)
    .select("id, url, thumb_url, alt, width, height")
    .maybeSingle();

  if (insertError && (role === "cover" || role === "before" || role === "after")) {
    return { ok: false, error: insertError.message, status: 500 };
  }
  if (insertError && role !== "cover" && role !== "before" && role !== "after") {
    console.warn("[knowledge-media] meta insert skipped:", insertError.message);
  }

  revalidateAfterUpload(entityType, entityId);

  return {
    ok: true,
    url: displayUrl.publicUrl,
    thumb_url: thumbUrl.publicUrl,
    media: (row as UploadKnowledgeMediaOk["media"]) ?? null,
    meta_saved: !insertError,
  };
}
