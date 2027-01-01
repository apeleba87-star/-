import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { eduBlogPath, eduIntentLabel } from "@/lib/edu-blog/constants";
import type { EduBlogPost } from "@/lib/edu-blog/queries";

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

export default function EduBlogPostCards({
  posts,
  categoryLabelById,
}: {
  posts: EduBlogPost[];
  categoryLabelById?: Map<string, string>;
}) {
  const useGrid = posts.length >= 2;
  return (
    <ul
      className={
        useGrid ? "mt-6 grid gap-3 sm:grid-cols-2" : "mx-auto mt-6 max-w-2xl"
      }
    >
      {posts.map((post) => {
        const intent = eduIntentLabel(post.edu_intent);
        const excerpt = shortExcerpt(post.excerpt);
        const categoryLabel =
          post.edu_category_id && categoryLabelById
            ? categoryLabelById.get(post.edu_category_id)
            : null;
        return (
          <li key={post.id} className="overflow-hidden rounded-2xl bg-white">
            <Link
              href={eduBlogPath(post.slug)}
              prefetch={false}
              className="group flex items-center gap-3 px-4 py-4 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] sm:px-5"
            >
              <span className="min-w-0 flex-1">
                {categoryLabel || intent ? (
                  <span className="flex flex-wrap gap-1.5">
                    {categoryLabel ? (
                      <span className="inline-flex rounded-md bg-[#e8f3ff] px-2 py-0.5 text-[11px] font-bold text-[#3182f6]">
                        {categoryLabel}
                      </span>
                    ) : null}
                    {intent ? (
                      <span className="inline-flex rounded-md bg-[#f2f4f6] px-2 py-0.5 text-[11px] font-bold text-[#4e5968]">
                        {intent}
                      </span>
                    ) : null}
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
  );
}
