import Link from "next/link";
import type { BlogContinueLink } from "@/lib/edu-blog/blog-continue";

export default function EduBlogContinueLinks({ links }: { links: BlogContinueLink[] }) {
  if (!links.length) return null;

  return (
    <section data-track="blog_continue" className="mt-8 space-y-3" aria-labelledby="edu-blog-continue-heading">
      <h2 id="edu-blog-continue-heading" className="text-[15px] font-extrabold tracking-tight text-[#191f28]">
        이어서 볼 곳
      </h2>
      <ul className="overflow-hidden rounded-2xl bg-[#f9fafb] ring-1 ring-[#e5e8eb]">
        {links.map((link, index) => (
          <li key={link.href} className={index < links.length - 1 ? "border-b border-[#e5e8eb]" : undefined}>
            <Link href={link.href} className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white">
              <span>
                <span className="block text-[15px] font-bold text-[#191f28]">{link.label}</span>
                <span className="mt-0.5 block text-[13px] text-[#8b95a1]">{link.hint}</span>
              </span>
              <span className="text-[13px] font-bold text-[#3182f6]">보기</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
