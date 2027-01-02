"use client";

import Link from "next/link";
import { useGrowthVariant } from "@/components/analytics/useGrowthVariant";
import type { MidLink } from "@/lib/edu-blog/mid-link";

export default function EduBlogMidLink({ link }: { link: MidLink }) {
  const variant = useGrowthVariant("blog_mid_link");
  if (variant !== "on") return null;
  return (
    <aside className="clear-both mt-8 border-y border-[#d9dce0]" aria-label={link.label}>
      <Link href={link.href} data-track="blog_mid" className="flex min-h-[56px] items-center gap-3 py-3.5 no-underline">
        <span className="min-w-0 flex-1 break-keep">
          <span className="block text-[14px] font-semibold text-[#555c66]">{link.label}</span>
          <span className="mt-0.5 block text-[17px] font-bold leading-snug text-[#0b57d0]">{link.title}</span>
        </span>
        <span aria-hidden className="text-[22px] text-[#0b57d0]">›</span>
      </Link>
    </aside>
  );
}
