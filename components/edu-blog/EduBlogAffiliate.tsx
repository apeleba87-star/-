"use client";

import Link from "next/link";
import AffiliateBuyLink from "@/components/affiliate/AffiliateBuyLink";
import AffiliateDisclosure from "@/components/affiliate/AffiliateDisclosure";
import { useAffiliateVariant } from "@/components/affiliate/useAffiliateVariant";
import type { BlogPick } from "@/lib/affiliate/blog-picks";
import { blogPickSource } from "@/lib/affiliate/experiments";

export type BlogSupply = { id: string; name: string };

/** 추천 카드 하나. 상단·중간 두 자리 중 배정된 곳에만 그린다. */
export function EduBlogPickSlot({
  pick,
  slot,
  hasMid,
}: {
  pick: BlogPick;
  slot: "top" | "mid";
  hasMid: boolean;
}) {
  // 노출은 top 자리에서만 한 번 집계
  const place = useAffiliateVariant("blog_place", hasMid, slot === "top");
  const labelVariant = useAffiliateVariant("blog_label", pick.coupang, slot === "top");
  const placed = hasMid ? place : "top";
  if (placed !== slot) return null;
  if (pick.coupang && !labelVariant) return null;

  const label = labelVariant === "price" ? "쿠팡에서 가격 보기" : "구매하기";
  const source = blogPickSource(hasMid ? placed : "only", labelVariant ?? "none");

  return (
    <aside
      aria-label={pick.heading}
      data-pick-slot={slot}
      data-track={`blog_pick_${slot}`}
      className="clear-both my-8 rounded-2xl border border-[#d0e4ff] bg-[#f5f9ff] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[17px] font-extrabold tracking-tight text-[#191f28]">{pick.heading}</p>
        {pick.coupang ? <AffiliateDisclosure variant="compact" /> : null}
      </div>
      <p className="mt-3 text-[12px] font-semibold text-[#6b7684]">{pick.brand}</p>
      <Link
        href={`/products/${pick.id}`}
        className="mt-0.5 block text-[16px] font-bold text-[#191f28] hover:underline"
      >
        {pick.name}
      </Link>
      {pick.summary ? (
        <p className="mt-1.5 text-[14px] leading-6 text-[#4e5968]">{pick.summary}</p>
      ) : null}
      {pick.caution ? (
        <p className="mt-2 text-[13px] leading-5 text-[#b4540a]">{pick.caution}</p>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <AffiliateBuyLink id={pick.id} source={source} label={label} />
        <Link href={`/products/${pick.id}`} className="text-[13px] font-bold text-[#3182f6] hover:underline">
          사용법·주의사항 보기
        </Link>
      </div>
    </aside>
  );
}

export function EduBlogSupplies({ items }: { items: BlogSupply[] }) {
  if (!items.length) return null;
  return (
    <section aria-label="준비물" className="mt-8 rounded-2xl bg-[#f9fafb] p-5 ring-1 ring-[#e5e8eb]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-extrabold tracking-tight text-[#191f28]">이 청소에 필요한 준비물</h2>
        <AffiliateDisclosure variant="compact" />
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <AffiliateBuyLink
              id={item.id}
              source="blog_supply"
              label={item.name}
              className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl bg-white px-4 text-[14px] font-bold text-[#191f28] ring-1 ring-[#e5e8eb] hover:ring-[#3182f6]"
            >
              <span>{item.name}</span>
              <span className="text-[12px] text-[#3182f6]">보기</span>
            </AffiliateBuyLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
