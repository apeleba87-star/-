import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type ExploreNextItem = {
  href: string;
  title: string;
  description?: string;
  badge?: string;
};

type Props = {
  heading?: string;
  items: ExploreNextItem[];
  className?: string;
};

/**
 * 토스·당근형 「이어서 확인」리스트 — 허브 없이 DB 간 이동.
 */
export default function ExploreNextList({
  heading = "이어서 확인",
  items,
  className = "",
}: Props) {
  if (!items.length) return null;

  return (
    <section data-track="next" className={`overflow-hidden rounded-2xl bg-white ${className}`.trim()}>
      <h2 className="border-b border-[#e5e8eb] px-4 py-3 text-[15px] font-extrabold tracking-tight text-[#191f28]">
        {heading}
      </h2>
      <ul className="divide-y divide-[#e5e8eb]">
        {items.map((item) => (
          <li key={item.href + item.title}>
            <Link
              href={item.href}
              className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
            >
              {item.badge ? (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f2f4f6] text-[11px] font-bold text-[#4e5968]">
                  {item.badge}
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold tracking-tight text-[#191f28]">
                  {item.title}
                </span>
                {item.description ? (
                  <span className="mt-0.5 block text-[13px] text-[#8b95a1] line-clamp-2">
                    {item.description}
                  </span>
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
