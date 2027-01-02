import Link from "next/link";
import { CompareLinks } from "@/components/compare/CompareParts";
import { listCompareImages, listComparisons } from "@/lib/compare/load";
import type { Comparison } from "@/lib/compare/data";
import { compareMetadata, jsonLdHtml } from "@/lib/compare/seo";
import { getBaseUrl } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = compareMetadata({
  title: "세정제 비교: 성분·사용량·주의사항",
  description: "배수구 세정제, 곰팡이 제거제, 세탁조 클리너 등 인기 세정제를 제조사와 초록누리 자료로 비교합니다.",
  path: "/compare",
});

function Group({ title, items, images }: { title: string; items: Comparison[]; images: Record<string, string> }) {
  if (!items.length) return null;
  return (
    <section className="mt-9">
      <h2 className="mb-2 text-[15px] font-bold text-[#555c66]">{title}</h2>
      <CompareLinks items={items} images={images} plain />
    </section>
  );
}

export default async function CompareIndexPage() {
  const [all, images] = await Promise.all([listComparisons(), listCompareImages()]);
  const base = getBaseUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "세정제 비교",
    url: `${base}/compare`,
    inLanguage: "ko-KR",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: all.map((c, n) => ({ "@type": "ListItem", position: n + 1, name: c.title, url: `${base}/compare/${c.slug}` })),
    },
  };
  return (
    <div className="min-h-screen bg-white text-[#111] break-keep">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <div className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
        <h1 className="text-[26px] font-bold tracking-tight sm:text-[30px]">세정제 비교</h1>
        <p className="mt-2 text-[17px] leading-normal text-[#333]">제조사와 초록누리 자료로 확인한 차이만 모았습니다.</p>
        {all.length ? (
          <>
            <Group images={images} title="제품군별" items={all.filter((c) => c.kind === "group")} />
            <Group images={images} title="1:1 비교" items={all.filter((c) => c.kind === "vs")} />
          </>
        ) : (
          <p className="mt-8 border-y border-[#d9dce0] py-8 text-center text-[#555c66]">
            비교 자료를 준비하고 있습니다. <Link href="/products" className="font-bold text-[#0b57d0]">제품 둘러보기</Link>
          </p>
        )}
      </div>
    </div>
  );
}
