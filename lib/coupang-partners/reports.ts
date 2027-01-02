import { unstable_cache } from "next/cache";
import {
  addDays,
  parseReportRow,
  type CoupangReportRow,
  type CoupangReports,
  type CoupangRevenueResult,
} from "@/lib/analytics/affiliate-weekly";
import { buildCoupangAuthorization, coupangApiPath, COUPANG_API_GATEWAY } from "@/lib/coupang-partners/hmac";

const TIMEOUT_MS = 8000;
const CACHE_SEC = 6 * 3600;
const FAILURE_BACKOFF_MS = 15 * 60_000;
const PAGE_SIZE = 1000;
const MAX_PAGES = 5;
const CHUNK_DAYS = 28; // API 한도: 요청당 30일

class ReportError extends Error {}

function credentials() {
  const accessKey = process.env.COUPANG_PARTNERS_ACCESS_KEY?.trim();
  const secretKey = process.env.COUPANG_PARTNERS_SECRET_KEY?.trim();
  return accessKey && secretKey ? { accessKey, secretKey } : null;
}

async function fetchChunk(
  kind: "commission" | "orders" | "cancels",
  from: string,
  to: string,
  signal: AbortSignal,
): Promise<CoupangReportRow[]> {
  const creds = credentials();
  if (!creds) throw new ReportError("API 키 없음");
  const rows: CoupangReportRow[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const path = coupangApiPath(`/reports/${kind}`, {
      startDate: from.replace(/-/g, ""),
      endDate: to.replace(/-/g, ""),
      page,
    });
    const res = await fetch(`${COUPANG_API_GATEWAY}${path}`, {
      headers: {
        Authorization: buildCoupangAuthorization("GET", path, creds.accessKey, creds.secretKey),
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal,
    });
    if (!res.ok) throw new ReportError(`${kind} HTTP ${res.status}`);
    const body = (await res.json()) as { rCode?: string | number; data?: unknown };
    if (String(body.rCode) !== "0") throw new ReportError(`${kind} rCode=${String(body.rCode).slice(0, 10)}`);
    if (body.data !== null && !Array.isArray(body.data)) throw new ReportError(`${kind} 응답 형식 오류`);
    const data = (body.data ?? []) as unknown[];
    for (const raw of data) {
      try {
        rows.push(parseReportRow(raw, kind !== "commission"));
      } catch (e) {
        throw new ReportError(`${kind} ${(e as Error).message}`);
      }
    }
    if (data.length < PAGE_SIZE) return rows;
  }
  throw new ReportError(`${kind} 데이터가 조회 한도를 넘었습니다`);
}

async function fetchReports(from: string, through: string): Promise<CoupangReports> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const chunks: [string, string][] = [];
  for (let s = from; s <= through; s = addDays(s, CHUNK_DAYS)) {
    const e = addDays(s, CHUNK_DAYS - 1);
    chunks.push([s, e < through ? e : through]);
  }
  const all = async (kind: "commission" | "orders" | "cancels") =>
    (await Promise.all(chunks.map(([s, e]) => fetchChunk(kind, s, e, controller.signal)))).flat();
  try {
    const [commission, orders, cancels] = await Promise.all([all("commission"), all("orders"), all("cancels")]);
    return { through, fetchedAt: new Date().toISOString(), commission, orders, cancels };
  } catch (e) {
    const timedOut = controller.signal.aborted;
    controller.abort();
    if (e instanceof ReportError) throw e;
    throw new ReportError(timedOut ? "응답 시간 초과" : "API 연결 또는 응답 오류");
  } finally {
    clearTimeout(timer);
  }
}

let lastError = "";
const cachedReports = unstable_cache(
  async (from: string, through: string) => {
    try {
      return await fetchReports(from, through);
    } catch (e) {
      lastError = e instanceof ReportError ? e.message : "";
      throw e;
    }
  },
  ["coupang-reports-v1"],
  { revalidate: CACHE_SEC },
);

// 호출 한도 보호: 같은 인스턴스 안에서 동시 요청을 합치고 실패 후에는 잠시 쉰다.
const inflight = new Map<string, Promise<CoupangRevenueResult>>();
let lastFailure: { at: number; message: string } | null = null;

/** 예외를 던지지 않는다. */
export async function loadCoupangRevenue(from: string, through: string): Promise<CoupangRevenueResult> {
  if (!credentials()) return { status: "unconfigured" };
  if (lastFailure && Date.now() - lastFailure.at < FAILURE_BACKOFF_MS) {
    return { status: "error", message: lastFailure.message };
  }
  const key = `${from}:${through}`;
  let p = inflight.get(key);
  if (!p) {
    p = (async (): Promise<CoupangRevenueResult> => {
      try {
        const reports = await cachedReports(from, through);
        lastFailure = null;
        return { status: "ok", reports };
      } catch (e) {
        const message = e instanceof ReportError ? e.message : lastError || "리포트 조회 실패";
        console.error("[coupang-reports]", message);
        lastFailure = { at: Date.now(), message };
        return { status: "error", message };
      } finally {
        inflight.delete(key);
      }
    })();
    inflight.set(key, p);
  }
  return p;
}
