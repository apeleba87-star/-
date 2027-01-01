import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ReportListPagination from "@/components/report/ReportListPagination";
import { eduBlogPath, eduIntentLabel } from "@/lib/edu-blog/constants";
import { listPublishedEduBlogPosts } from "@/lib/edu-blog/queries";
import {
  clampReportListPage,
  parseReportListPage,
  reportListPageCount,
} from "@/lib/report/report-list-pagination";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

/** 청소지식 목록 — 페이지당 글 수 (페이지 export 금지 → 파일 내부 상수) */
const EDU_BLOG_PAGE_SIZE = 12;

export const metadata: Metadata = buildPageMetadata({
  title: "청소지식 | 클린아이덱스",
  description:
    "오염이 생기는 이유부터, 맞는 세제까지. 청소지식에서 원인·제거·예방을 읽고 관련 제품으로 이어집니다.",
  path: "/blog",
});

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function shortExcerpt(excerpt: string | null, max = 72): string | null {
  if (!excerpt) return null;
  const oneLine = excerpt.replace(/\s+/g, " ").trim();
  if (oneLine.length <= max) return oneLine;
  return `${oneLine.slice(0, max).trim()}…`;
}

function buildBlogPageHref(page: number): string {
  return page <= 1 ? "/blog" : `/blog?page=${page}`;
}

export default async function BlogHubPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: rawPage } = await searchParams;
  const posts = await listPublishedEduBlogPosts();
  const totalCount = posts.length;
  const page = clampReportListPage(
    parseReportListPage(rawPage),
    totalCount,
    EDU_BLOG_PAGE_SIZE
  );
  const pageCount = reportListPageCount(totalCount, EDU_BLOG_PAGE_SIZE);
  const start = (page - 1) * EDU_BLOG_PAGE_SIZE;
  const pagePosts = posts.slice(start, start + EDU_BLOG_PAGE_SIZE);
  const useGrid = pagePosts.length >= 2;
  const rangeEnd = Math.min(start + pagePosts.length, totalCount);

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <div className="page-shell py-6 sm:py-10">
        <nav className="mb-6 text-[13px] font-medium text-[#8b95a1]">
          <Link href="/" className="hover:text-[#191f28]">
            홈
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#191f28]">블로그</span>
        </nav>

        <header className="mb-6">
          <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-4xl">
            블로그
          </h1>
          <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#8b95a1]">
            오염이 생기는 이유부터, 맞는 세제까지
          </p>
          <p className="mt-2 text-[13px] font-bold text-[#4e5968]">
            {totalCount === 0
              ? "0개 글"
              : pageCount > 1
                ? `최신 글 · ${start + 1}–${rangeEnd} / ${totalCount}`
                : `${totalCount}개 글`}
          </p>
        </header>

        {totalCount === 0 ? (
          <p className="mt-10 text-center text-[#8b95a1]">아직 발행된 글이 없습니다.</p>
        ) : (
          <>
            <ul
              className={
                useGrid
                  ? "mt-2 grid gap-3 sm:grid-cols-2"
                  : "mx-auto mt-2 max-w-2xl"
              }
            >
              {pagePosts.map((post) => {
                const intent = eduIntentLabel(post.edu_intent);
                const excerpt = shortExcerpt(post.excerpt);
                return (
                  <li key={post.id} className="overflow-hidden rounded-2xl bg-white">
                    <Link
                      href={eduBlogPath(post.slug)}
                      prefetch={false}
                      className="group flex items-center gap-3 px-4 py-4 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] sm:px-5"
                    >
                      <span className="min-w-0 flex-1">
                        {intent ? (
                          <span className="inline-flex rounded-md bg-[#e8f3ff] px-2 py-0.5 text-[11px] font-bold text-[#3182f6]">
                            {intent}
                          </span>
                        ) : null}
                        <span className="mt-1 block text-[16px] font-bold leading-snug tracking-tight text-[#191f28] sm:text-[17px]">
                          {post.title}
                        </span>
                        {excerpt ? (
                          <span className="mt-1 block line-clamp-2 text-[13px] leading-5 text-[#8b95a1]">
                            {excerpt}
                          </span>
                        ) : null}
                        <time
                          dateTime={post.published_at}
                          className="mt-2 block text-[12px] font-medium text-[#b0b8c1]"
                        >
                          {formatDate(post.published_at)}
                        </time>
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <ReportListPagination
              page={page}
              totalCount={totalCount}
              buildHref={buildBlogPageHref}
              pageSize={EDU_BLOG_PAGE_SIZE}
            />
          </>
        )}
      </div>
    </main>
  );
}
