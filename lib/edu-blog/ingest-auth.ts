import type { NextRequest } from "next/server";

/**
 * 청소지식 외부 연동 API 인증.
 * `Authorization: Bearer EDU_BLOG_INGEST_SECRET` 또는 `x-ingest-secret` 헤더.
 */
export function verifyEduBlogIngestSecret(req: NextRequest): boolean {
  const secret = process.env.EDU_BLOG_INGEST_SECRET?.trim();
  if (!secret) return false;
  if (req.headers.get("x-ingest-secret") === secret) return true;
  const auth = req.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  return bearer === secret;
}
