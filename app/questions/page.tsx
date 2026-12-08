import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircleQuestion } from "lucide-react";
import QuestionsBoardTable from "@/components/questions/QuestionsBoardTable";
import ReportListPagination from "@/components/report/ReportListPagination";
import {
  QUESTIONS_LIST_PAGE_SIZE,
  questionNewPath,
} from "@/lib/questions/constants";
import { getQuestionPlaceLabel } from "@/lib/questions/places";
import { listPublishedQuestions } from "@/lib/questions/queries";
import { getMergedProductById } from "@/lib/knowledge-hub/product-catalog";
import {
  getContaminantById,
  getMaterialById,
} from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";
import {
  clampReportListPage,
  parseReportListPage,
} from "@/lib/report/report-list-pagination";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

type Props = {
  searchParams: Promise<{
    product?: string;
    contaminant?: string;
    material?: string;
    place?: string;
    page?: string;
  }>;
};

function buildQuestionsPageHref(
  page: number,
  sp: {
    product?: string;
    contaminant?: string;
    material?: string;
    place?: string;
  },
): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (sp.product) params.set("product", sp.product);
  if (sp.contaminant) params.set("contaminant", sp.contaminant);
  if (sp.material) params.set("material", sp.material);
  if (sp.place) params.set("place", sp.place);
  const q = params.toString();
  return q ? `/questions?${q}` : "/questions";
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const hasFilter = Boolean(
    sp.product || sp.contaminant || sp.material || sp.place,
  );
  const meta = buildPageMetadata({
    title: "청소 질문",
    description: "제품·오염·재질·장소별 청소 질문과 답변.",
    path: "/questions",
  });
  if (hasFilter) {
    return { ...meta, robots: { index: false, follow: true } };
  }
  return meta;
}

export default async function QuestionsListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const requested = parseReportListPage(sp.page);

  const first = await listPublishedQuestions({
    productId: sp.product,
    contaminantId: sp.contaminant,
    materialId: sp.material,
    placeId: sp.place,
    page: 1,
  });

  const page = clampReportListPage(
    requested,
    first.total,
    QUESTIONS_LIST_PAGE_SIZE,
  );

  const { items, total } =
    page === 1
      ? first
      : await listPublishedQuestions({
          productId: sp.product,
          contaminantId: sp.contaminant,
          materialId: sp.material,
          placeId: sp.place,
          page,
        });

  let filterLabel: string | null = null;
  if (sp.product) {
    const p = await getMergedProductById(sp.product);
    filterLabel = p ? `제품: ${p.name}` : `제품: ${sp.product}`;
  } else if (sp.contaminant) {
    const c = getContaminantById(sp.contaminant);
    filterLabel = c ? `오염: ${c.name}` : `오염: ${sp.contaminant}`;
  } else if (sp.material) {
    const m = getMaterialById(sp.material);
    filterLabel = m ? `재질: ${m.name}` : `재질: ${sp.material}`;
  } else if (sp.place) {
    filterLabel = `장소: ${getQuestionPlaceLabel(sp.place) ?? sp.place}`;
  }

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <div className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pb-32 sm:pt-8">
        <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-3xl">
          질문
        </h1>
        <p className="mt-2 text-[14px] text-[#8b95a1]">
          제품·오염·장비에 대해 묻고 답합니다.
        </p>

        {filterLabel ? (
          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[14px] font-medium text-[#333d4b]">
            필터 · {filterLabel}{" "}
            <Link href="/questions" className="ml-2 font-bold text-[#3182f6] hover:underline">
              해제
            </Link>
          </p>
        ) : null}

        <QuestionsBoardTable items={items} />

        <ReportListPagination
          page={page}
          totalCount={total}
          pageSize={QUESTIONS_LIST_PAGE_SIZE}
          buildHref={(p) => buildQuestionsPageHref(p, sp)}
        />
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <Link
          href={questionNewPath()}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#3182f6] px-5 py-3.5 text-[15px] font-extrabold text-white shadow-[0_8px_24px_rgba(49,130,246,0.35)] transition hover:bg-[#1b64da] active:scale-[0.98]"
        >
          <MessageCircleQuestion className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          질문하기
        </Link>
      </div>
    </main>
  );
}
