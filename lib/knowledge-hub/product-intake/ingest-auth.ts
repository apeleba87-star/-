import crypto from "crypto";
import type { NextRequest } from "next/server";

/** 비밀키가 이보다 짧으면 설정 실수로 보고 모든 요청을 거부한다. */
const MIN_SECRET_LENGTH = 32;

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

/** 길이가 달라도 같은 시간이 걸리도록 해시 후 timingSafeEqual 로 비교한다. */
function safeEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

/**
 * 제품 인입 API 인증.
 * `Authorization: Bearer PRODUCT_INGEST_SECRET` 또는 `x-ingest-secret` 헤더.
 * 청소지식(EDU_BLOG_INGEST_SECRET)·CRON_SECRET 과 별도 키.
 * 환경변수가 없거나 너무 짧으면 항상 false (fail closed).
 */
export function verifyProductIngestSecret(req: NextRequest): boolean {
  const secret = process.env.PRODUCT_INGEST_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) return false;

  const headerSecret = req.headers.get("x-ingest-secret");
  if (headerSecret && safeEqual(headerSecret, secret)) return true;

  const auth = req.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : null;
  if (bearer && safeEqual(bearer, secret)) return true;

  return false;
}

/** 서버 설정 문제(키 없음·너무 짧음)를 인증 실패와 구분하기 위한 확인 */
export function isProductIngestConfigured(): boolean {
  const secret = process.env.PRODUCT_INGEST_SECRET?.trim();
  return Boolean(secret && secret.length >= MIN_SECRET_LENGTH);
}
