import Link from "next/link";
import { ChevronRight, MessageCircleQuestion } from "lucide-react";
import { productNameLabelKo } from "@/lib/knowledge-hub/brand-labels";
import { questionNewPath, questionPath } from "@/lib/questions/constants";
import type { QuestionListItem } from "@/lib/questions/types";

type Props = {
  productId: string;
  productName: string;
  questions: QuestionListItem[];
};

export default function ProductQuestionsBlock({
  productId,
  productName,
  questions,
}: Props) {
  const nameKo = productNameLabelKo(productName);

  return (
    <section id="questions" className="mb-5 scroll-mt-28">
      <div className="mb-2 flex items-baseline justify-between gap-3 px-0.5">
        <h2 className="text-[15px] font-extrabold tracking-tight text-[#191f28]">
          이 제품 관련 질문
        </h2>
        <Link
          href={questionNewPath(productId)}
          className="text-[13px] font-bold text-[#3182f6] hover:underline"
        >
          질문하기
        </Link>
      </div>
      <p className="mb-3 text-[13px] text-[#8b95a1]">
        {nameKo}에 대해 현장에서 막히면 남겨 보세요.
      </p>

      <div className="overflow-hidden rounded-2xl bg-white">
        {questions.length === 0 ? (
          <div className="px-4 py-5">
            <p className="text-[14px] font-semibold text-[#191f28]">아직 질문이 없습니다</p>
            <p className="mt-1 text-[13px] text-[#8b95a1]">첫 질문을 남기면 같은 현장 사람이 답합니다.</p>
            <Link
              href={questionNewPath(productId)}
              className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#3182f6] text-[15px] font-bold text-white hover:bg-[#1b64da]"
            >
              <MessageCircleQuestion className="h-4 w-4" aria-hidden />
              질문하기
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-[#e5e8eb]">
            {questions.map((q) => (
              <li key={q.id}>
                <Link
                  href={questionPath(q.id, q.slug)}
                  className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f2f4f6] text-[11px] font-bold text-[#4e5968]">
                    질문
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
                      {q.title}
                    </span>
                    <span
                      className={`mt-0.5 block text-[13px] ${
                        q.answer_count > 0 ? "font-semibold text-[#3182f6]" : "text-[#8b95a1]"
                      }`}
                    >
                      답변 {q.answer_count}
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={questionNewPath(productId)}
                className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ff] text-[#3182f6]">
                  <MessageCircleQuestion className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
                    새 질문 남기기
                  </span>
                  <span className="mt-0.5 block text-[13px] text-[#8b95a1]">
                    {nameKo} · 현장 막힘
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
              </Link>
            </li>
          </ul>
        )}
      </div>
    </section>
  );
}
