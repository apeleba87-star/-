import Link from "next/link";
import type { Metadata } from "next";
import { SITE_OPERATOR, operatorSupportEmail } from "@/lib/site/operator";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "문의",
  description: `${SITE_OPERATOR.serviceName} 문의 · ${SITE_OPERATOR.tradeName}`,
  path: "/contact",
});

const TOPIC_COPY: Record<
  string,
  { title: string; blurb: string; mailSubject: string }
> = {
  supply: {
    title: "입점·대량 문의",
    blurb: "제품 입점, 대량·업무용 구매, 브랜드 제휴 문의입니다.",
    mailSubject: "[클린아이덱스] 입점·대량 문의",
  },
  field: {
    title: "현장 특수 문의",
    blurb: "제품만으로 해결이 어려운 현장·특수 오염 관련 문의입니다.",
    mailSubject: "[클린아이덱스] 현장 특수 문의",
  },
  partner: {
    title: "제휴 문의",
    blurb: "광고·스폰서·제휴 관련 문의입니다.",
    mailSubject: "[클린아이덱스] 제휴 문의",
  },
};

type SearchParams = Promise<{ topic?: string; product?: string; pollution?: string }>;

export default async function ContactPage({
  searchParams,
}: {
  searchParams?: SearchParams;
}) {
  const sp = searchParams ? await searchParams : {};
  const topic = (sp.topic ?? "").trim();
  const productId = (sp.product ?? "").trim();
  const pollutionId = (sp.pollution ?? "").trim();
  const topicMeta = TOPIC_COPY[topic] ?? null;

  const email = operatorSupportEmail();
  const subjectParts = [
    topicMeta?.mailSubject ?? "[클린아이덱스] 문의",
    productId ? `product=${productId}` : null,
    pollutionId ? `pollution=${pollutionId}` : null,
  ].filter(Boolean);
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subjectParts.join(" · "))}`;

  return (
    <div className="min-h-screen bg-[#f2f4f6]">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link href="/" className="mb-6 inline-block text-[13px] font-medium text-[#8b95a1] hover:text-[#191f28]">
          ← 홈
        </Link>
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28]">
          {topicMeta?.title ?? "문의"}
        </h1>
        <p className="mt-3 text-[15px] text-[#8b95a1]">
          {topicMeta?.blurb ??
            `${SITE_OPERATOR.serviceName} 이용·제휴·개인정보 관련 문의는 아래로 연락해 주세요.`}
        </p>

        {(productId || pollutionId) && (
          <div className="mt-4 overflow-hidden rounded-2xl bg-white px-4 py-3 text-[13px] text-[#4e5968]">
            <p className="font-bold text-[#191f28]">문의 맥락</p>
            {productId ? (
              <p className="mt-1">
                제품:{" "}
                <Link
                  href={`/products/${encodeURIComponent(productId)}`}
                  className="font-semibold text-[#3182f6] hover:underline"
                >
                  {productId}
                </Link>
              </p>
            ) : null}
            {pollutionId ? (
              <p className="mt-1">
                오염:{" "}
                <Link
                  href={`/pollution/${encodeURIComponent(pollutionId)}`}
                  className="font-semibold text-[#3182f6] hover:underline"
                >
                  {pollutionId}
                </Link>
              </p>
            ) : null}
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-2xl bg-white">
          <a
            href={mailto}
            className="flex min-h-[52px] items-center justify-center bg-[#3182f6] text-[15px] font-bold text-white hover:bg-[#1b64da]"
          >
            이메일로 문의하기
          </a>
          <a
            href={`tel:${SITE_OPERATOR.phoneTel}`}
            className="flex min-h-[48px] items-center justify-center border-t border-[#e5e8eb] text-[15px] font-bold text-[#191f28] hover:bg-[#f9fafb]"
          >
            전화 {SITE_OPERATOR.phoneDisplay}
          </a>
        </div>

        <dl className="mt-8 space-y-4 text-sm text-[#333d4b]">
          <div>
            <dt className="font-bold text-[#191f28]">상호</dt>
            <dd className="mt-1">{SITE_OPERATOR.tradeName}</dd>
          </div>
          <div>
            <dt className="font-bold text-[#191f28]">대표</dt>
            <dd className="mt-1">{SITE_OPERATOR.ceoName}</dd>
          </div>
          <div>
            <dt className="font-bold text-[#191f28]">이메일</dt>
            <dd className="mt-1">
              <a href={mailto} className="font-medium text-[#3182f6] hover:underline">
                {email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-bold text-[#191f28]">사업자등록번호</dt>
            <dd className="mt-1">{SITE_OPERATOR.businessNumber}</dd>
          </div>
          {SITE_OPERATOR.address ? (
            <div>
              <dt className="font-bold text-[#191f28]">주소</dt>
              <dd className="mt-1">{SITE_OPERATOR.address}</dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-8 text-[13px] text-[#8b95a1]">
          제품 사용법은{" "}
          <Link href="/products" className="font-semibold text-[#3182f6] hover:underline">
            제품 DB
          </Link>
          ·현장 질문은{" "}
          <Link href="/questions" className="font-semibold text-[#3182f6] hover:underline">
            질문
          </Link>
          을 먼저 확인해 주세요. 견적·입찰은 공개 메뉴에 두지 않습니다.
        </p>
      </div>
    </div>
  );
}
