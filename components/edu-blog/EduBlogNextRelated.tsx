import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { eduBlogPath, eduIntentLabel } from "@/lib/edu-blog/constants";
import type { EduBlogPost } from "@/lib/edu-blog/queries";

type Props = {
  nextPost: EduBlogPost | null;
  relatedPosts: EduBlogPost[];
  postPath?: (slug: string) => string;
};

export default function EduBlogNextRelated({
  nextPost,
  relatedPosts,
  postPath = eduBlogPath,
}: Props) {
  if (!nextPost && relatedPosts.length === 0) return null;

  const rows: { key: string; href: string; badge: string; title: string; hint?: string; next?: boolean }[] =
    [];
  if (nextPost) {
    rows.push({
      key: nextPost.id,
      href: postPath(nextPost.slug),
      badge: "다음",
      title: nextPost.title,
      hint: eduIntentLabel(nextPost.edu_intent) || undefined,
      next: true,
    });
  }
  for (const post of relatedPosts) {
    rows.push({
      key: post.id,
      href: postPath(post.slug),
      badge: "관련",
      title: post.title,
      hint: eduIntentLabel(post.edu_intent) || undefined,
    });
  }

  return (
    <section
      id="edu-blog-next-section"
      className="mt-12 scroll-mt-24 space-y-3"
      aria-labelledby="edu-blog-next-heading"
    >
      <h2
        id="edu-blog-next-heading"
        className="text-[15px] font-extrabold tracking-tight text-[#191f28]"
      >
        다음 글
      </h2>
      <ul className="overflow-hidden rounded-2xl bg-white">
        {rows.map((row, i) => (
          <li key={row.key} className={i < rows.length - 1 ? "border-b border-[#e5e8eb]" : undefined}>
            <Link
              href={row.href}
              data-track={row.next ? "blog_next" : "blog_related"}
              className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] ${
                row.next ? "bg-[#e8f3ff]/60" : ""
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-bold ${
                  row.next
                    ? "bg-[#3182f6] text-white"
                    : "bg-[#f2f4f6] text-[#4e5968]"
                }`}
              >
                {row.badge}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
                  {row.title}
                </span>
                {row.hint ? (
                  <span className="mt-0.5 block text-[13px] text-[#8b95a1]">{row.hint}</span>
                ) : null}
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
