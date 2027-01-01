import Link from "next/link";
import { questionNewPath, questionPath } from "@/lib/questions/constants";
import type { QuestionListItem } from "@/lib/questions/types";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type Props = {
  items: QuestionListItem[];
};

export default function QuestionsBoardTable({ items }: Props) {
  if (items.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-[#e5e8eb] bg-white px-4 py-12 text-center">
        <p className="text-[15px] font-medium text-[#8b95a1]">등록된 질문이 없습니다.</p>
        <Link
          href={questionNewPath()}
          className="mt-4 inline-flex text-[14px] font-bold text-[#3182f6] hover:underline"
        >
          첫 질문 올리기
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-6 overflow-hidden rounded-2xl bg-white">
      {items.map((q, i) => {
        const answers = Number(q.answer_count ?? 0);
        const hasAnswers = answers > 0;
        const views = Number(q.view_count ?? 0).toLocaleString("ko-KR");
        const author = q.author_display_name?.trim() || "회원";

        return (
          <li
            key={q.id}
            className={i < items.length - 1 ? "border-b border-[#e5e8eb]" : undefined}
          >
            <Link
              href={questionPath(q.id, q.slug)}
              prefetch={false}
              className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] sm:gap-4 sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <p className="break-keep text-[15px] font-bold leading-snug tracking-tight text-[#191f28] sm:text-[16px]">
                  {q.title}
                </p>
                {q.primary_product_name ? (
                  <p className="mt-1 truncate text-[12px] font-semibold text-[#8b95a1]">
                    {q.primary_product_name}
                  </p>
                ) : null}
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8b95a1]">
                  <span className="font-semibold text-[#4e5968]">{author}</span>
                  <span aria-hidden>·</span>
                  <span>{formatDate(q.created_at)}</span>
                  <span aria-hidden>·</span>
                  <span>조회 {views}</span>
                </p>
              </div>

              <div
                className={`flex h-[52px] w-[52px] shrink-0 flex-col items-center justify-center rounded-xl sm:h-[56px] sm:w-[56px] ${
                  hasAnswers
                    ? "bg-[#e8f3ff] text-[#3182f6]"
                    : "bg-[#f2f4f6] text-[#b0b8c1]"
                }`}
                aria-label={`답변 ${answers}`}
              >
                <span className="text-lg font-extrabold tabular-nums leading-none sm:text-xl">
                  {answers}
                </span>
                <span className="mt-1 text-[10px] font-bold leading-none tracking-tight">
                  답변
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
