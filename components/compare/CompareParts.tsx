import Link from "next/link";
import { COMPARE_BRIEF, type Comparison, type UsageQa, type Verdict } from "@/lib/compare/data";
import type { ProductSource } from "@/lib/compare/load";

export function ProductPhoto({ src, size, className = "", eager, alt = "" }: { src: string | null; size: number; className?: string; eager?: boolean; alt?: string }) {
  const box = { width: size, height: size };
  if (!src) return <span aria-hidden style={box} className={`flex shrink-0 items-center justify-center bg-[#f1f2f4] text-center text-[12px] font-normal text-[#555c66] ${className}`}>{size >= 60 ? "사진 없음" : ""}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" style={box} className={`shrink-0 bg-white object-contain ${className}`} />
  );
}

export function Fold({ title, children, toggle }: { title: React.ReactNode; children: React.ReactNode; toggle?: boolean }) {
  return (
    <details className="group">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 py-3 text-[17px] font-semibold leading-snug text-[#111] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{title}</span>
        {toggle ? (
          <span aria-hidden className="shrink-0 text-[15px] font-semibold text-[#0b57d0]">
            <span className="group-open:hidden">펼치기</span>
            <span className="hidden group-open:inline">접기</span>
          </span>
        ) : (
          <>
            <span aria-hidden className="w-5 shrink-0 text-center text-[22px] font-normal leading-none text-[#555c66] group-open:hidden">+</span>
            <span aria-hidden className="hidden w-5 shrink-0 text-center text-[22px] font-normal leading-none text-[#555c66] group-open:block">−</span>
          </>
        )}
      </summary>
      {children}
    </details>
  );
}

export function CompareLinks({ items, plain, images = {} }: { items: Comparison[]; plain?: boolean; images?: Record<string, string> }) {
  return (
    <ul data-track="compare_links" className="m-0 list-none divide-y divide-[#d9dce0] border-y border-[#d9dce0] bg-white p-0">
      {items.map((c) => (
        <li key={c.slug} className="m-0">
          <Link href={`/compare/${c.slug}`} className={`flex min-h-[56px] items-center gap-3 py-3.5 text-[#111] no-underline hover:bg-[#f7f8f9] ${plain ? "" : "px-4"}`}>
            {c.ids.some((id) => images[id]) ? (
              <span className="flex shrink-0 gap-1">
                {c.ids.filter((id) => images[id]).slice(0, 2).map((id) => <ProductPhoto key={id} src={images[id]} size={52} />)}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold leading-snug">{c.shortTitle}</span>
              <span className="mt-1 block text-[15px] leading-snug text-[#555c66]">
                {COMPARE_BRIEF[c.slug]?.lead ?? (c.kind === "vs" ? "1:1 비교" : `제품 ${c.ids.length}개`)}
              </span>
            </span>
            <span aria-hidden className="text-[22px] leading-none text-[#555c66]">›</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SourceLinks({ sources }: { sources: ProductSource[] }) {
  return (
    <>
      {sources.map((s, i) => (
        <span key={s.url}>
          {i > 0 ? ", " : ""}
          <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-[#444] underline">
            {s.title}
          </a>
        </span>
      ))}
    </>
  );
}

const VERDICT: Record<Verdict, { label: string; cls: string }> = {
  yes: { label: "가능", cls: "text-[#0b7a43]" },
  no: { label: "불가", cls: "text-[#c62828]" },
  caution: { label: "조건부", cls: "text-[#a35a00]" },
};

function Head({ children }: { children: string }) {
  return (
    <h2 className="m-0 mb-3.5 flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.02em] text-[#191f28]">
      <span className="h-5 w-1 rounded-sm bg-[#3182f6]" aria-hidden />
      {children}
    </h2>
  );
}

export function ProductCompareInfo({ qa, comparisons, sources }: { qa: UsageQa[]; comparisons: Comparison[]; sources: ProductSource[] }) {
  return (
    <div className="mb-6 space-y-6 break-keep">
      {qa.length ? (
        <section>
          <Head>여기에 써도 되나요?</Head>
          <div className="divide-y divide-[#d9dce0] border-y border-[#d9dce0] bg-white px-4">
            {qa.map((x) => (
              <details key={x.q} open={x.v === "caution"}>
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-3 text-[16px] font-semibold leading-snug text-[#111] [&::-webkit-details-marker]:hidden">
                  <span>{x.q}</span>
                  <span className={`shrink-0 font-bold ${VERDICT[x.v].cls}`}>{VERDICT[x.v].label}</span>
                </summary>
                <p className="m-0 pb-4 text-[15px] leading-relaxed text-[#333]">{x.a}</p>
              </details>
            ))}
          </div>
          <p className="m-0 mt-2 text-[14px] text-[#555c66]">질문을 누르면 이유가 나옵니다.</p>
          {sources.length ? (
            <details className="text-[14px] leading-relaxed text-[#555c66]">
              <summary className="cursor-pointer py-2 underline">근거 보기</summary>
              <p className="m-0"><SourceLinks sources={sources} /></p>
            </details>
          ) : null}
        </section>
      ) : null}
      {comparisons.length ? (
        <section>
          <Head>비슷한 제품과 비교</Head>
          <CompareLinks items={comparisons} />
        </section>
      ) : null}
    </div>
  );
}
