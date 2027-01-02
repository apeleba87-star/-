import Link from "next/link";
import { notFound } from "next/navigation";
import AffiliateBuyLink from "@/components/affiliate/AffiliateBuyLink";
import { CompareLinks, Fold, ProductPhoto, SourceLinks } from "@/components/compare/CompareParts";
import { COUPANG_PARTNERS_DISCLOSURE } from "@/lib/affiliate/coupang-disclosure";
import { costForMl, formatKrw } from "@/lib/compare/cost";
import { COMPARISONS, COMPARE_BRIEF, COMPARE_CHECKED_AT } from "@/lib/compare/data";
import { listComparisons, loadComparison, type CompareItem } from "@/lib/compare/load";
import { absoluteUrl, compareImages, compareMetadata, jsonLdHtml } from "@/lib/compare/seo";
import { eduBlogPath } from "@/lib/edu-blog/constants";
import { resolveEduBlogCanonicalSlug } from "@/lib/edu-blog/duplicate-canonical";
import { listPublishedEduBlogPosts } from "@/lib/edu-blog/queries";
import { getBaseUrl } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const c = COMPARISONS.find((x) => x.slug === slug);
  if (!c) return { title: "세정제 비교" };
  return compareMetadata({ title: c.title, description: c.description, path: `/compare/${c.slug}`, image: compareImages(c)[0], article: true });
}

const SELLER: Record<string, string> = { coupang: "쿠팡", smartstore: "스마트스토어" };
const UNKNOWN = <span className="font-normal text-[#6b7684]">확인 안 됨</span>;

type Row = { label: string; cell: (i: CompareItem) => React.ReactNode };

const columns = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` });

/** 두 제품 핵심 비교 */
function KeyTable({ caption, items, rows, photos }: { caption: string; items: CompareItem[]; rows: Row[]; photos: boolean }) {
  const cols = columns(items.length);
  return (
    <table role="table" className="block w-full text-[16px] leading-snug text-[#111]">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="block">
        <tr role="row" style={cols} className="grid gap-4 border-b-2 border-[#111] pb-3">
          {items.map((i) => (
            <th key={i.id} role="columnheader" scope="col" className="text-left text-[17px] font-bold">
              <Link href={`/products/${i.id}`} className="hover:underline">
                {photos ? <ProductPhoto src={i.imageUrl} size={140} className="mb-2.5" eager alt={i.name} /> : null}
                {i.short}
              </Link>
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block divide-y divide-[#d9dce0] border-b border-[#d9dce0]">
        {rows.map((r) => (
          <tr key={r.label} role="row" style={cols} className="grid gap-x-4 gap-y-1.5 py-3.5">
            <th role="rowheader" scope="row" className="col-span-full text-left text-[14px] font-medium text-[#555c66]">{r.label}</th>
            {items.map((i) => (
              <td key={i.id} role="cell" className="min-w-0 font-semibold">{r.cell(i)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 전체 비교표. 항목마다 제목 띠를 두고, 3개 이상이면 모바일에서 한 줄에 한 제품씩 쌓는다. */
function FullTable({ caption, items, rows, photos }: { caption: string; items: CompareItem[]; rows: Row[]; photos: boolean }) {
  const stack = items.length > 2;
  const s = (mobile: string) => (stack ? mobile : "");
  const cols = columns(items.length);
  return (
    <table role="table" className="block w-full text-[16px] leading-normal text-[#111]">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className={`sticky top-[56px] z-10 block bg-white ${s("max-sm:sr-only")}`}>
        <tr role="row" style={cols} className="grid border-b-2 border-[#111]">
          {items.map((i) => (
            <th key={i.id} role="columnheader" scope="col" className="flex items-center gap-2 px-3 py-3 text-left text-[16px] font-bold leading-snug">
              {photos ? <ProductPhoto src={i.imageUrl} size={40} /> : null}
              <Link href={`/products/${i.id}`} className="hover:underline">{i.short}</Link>
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="block">
        {rows.map((r) => (
          <tr key={r.label} role="row" style={cols} className={`grid ${s("max-sm:mb-5 max-sm:flex max-sm:flex-col max-sm:border max-sm:border-[#c9ced4]")}`}>
            <th role="rowheader" scope="row" className="col-span-full bg-[#e9ecf0] px-3 py-2 text-left text-[15px] font-bold text-[#111]">{r.label}</th>
            {items.map((i) => (
              <td key={i.id} role="cell" className={`min-w-0 border-l border-[#e1e4e8] px-3 py-3 font-medium [&:nth-child(2)]:border-l-0 ${s("max-sm:flex max-sm:items-center max-sm:gap-3 max-sm:border-l-0 max-sm:border-t max-sm:py-2.5 max-sm:[&:nth-child(2)]:border-t-0")}`}>
                {stack ? (
                  <span aria-hidden className="flex w-[44%] shrink-0 items-center gap-2 text-[14px] font-normal leading-snug text-[#444b55] sm:hidden">
                    {photos ? <ProductPhoto src={i.imageUrl} size={32} /> : null}
                    {i.short}
                  </span>
                ) : null}
                <span className="min-w-0 flex-1">{r.cell(i)}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 답의 첫 문장을 굵게 */
function Answer({ text }: { text: string }) {
  const cut = text.indexOf(". ");
  if (cut < 0) return <>{text}</>;
  return (
    <>
      <b className="text-[#111]">{text.slice(0, cut + 1)}</b> {text.slice(cut + 2)}
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-[76px] shrink-0 font-bold text-[#111]">{label}</dt>
      <dd className="min-w-0 text-[#333]">{children}</dd>
    </div>
  );
}

export default async function ComparePage({ params }: Props) {
  const { slug } = await params;
  const [c, all, posts] = await Promise.all([loadComparison(slug), listComparisons(), listPublishedEduBlogPosts().catch(() => [])]);
  if (!c) notFound();

  const brief = COMPARE_BRIEF[c.slug];
  const subtitle = c.title.includes(": ")
    ? c.title.split(": ")[1]
    : c.slug === "yuhanrox-vs-homestar-mold"
      ? "유한락스 곰팡이제거제와 홈스타 뿌리는 곰팡이 싹 차이"
      : "3M 프리미엄 스티커 크리너와 오공 스티커제거제 차이";
  const source = `${c.kind === "vs" ? "vs" : "compare"}_${c.slug}`;
  const hasPrice = c.items.some((i) => i.price);
  const toRow = (r: { key: string; label: string }): Row => ({ label: r.label, cell: (i) => i.facts[r.key] ?? UNKNOWN });
  const cost = (i: CompareItem, ml?: number) => (i.price && ml ? formatKrw(costForMl(i.price, ml)) : UNKNOWN);
  const doseRows: Row[] = hasPrice ? (c.doses ?? []).map((d) => ({ label: d.label, cell: (i) => cost(i, i.doseMl?.[d.key]) })) : [];

  const keyRows = [...brief.keys.map((k) => toRow(c.rows.find((r) => r.key === k)!)), ...doseRows];
  const isSame = (key: string) => new Set(c.items.map((i) => i.facts[key] ?? "")).size === 1;
  const sameRows = c.rows.filter((r) => isSame(r.key));
  const allRows: Row[] = [...c.rows.filter((r) => !isSame(r.key)).map(toRow), ...doseRows];
  const photos = c.items.some((i) => i.imageUrl);
  const credits = [...new Set(c.items.map((i) => i.imageCredit).filter((x) => !!x))];
  if (hasPrice) {
    allRows.push(
      { label: "100ml당 가격", cell: (i) => cost(i, 100) },
      {
        label: "조사 가격",
        cell: (i) =>
          i.price ? (
            <>
              {i.price.packLabel} {formatKrw(i.price.priceKrw)}
              <span className="block text-[13px] font-normal text-[#555c66]">
                {SELLER[i.price.seller] ?? i.price.seller} · {i.price.pricedAt}
              </span>
            </>
          ) : (
            UNKNOWN
          ),
      }
    );
  }

  const pickOf = (id: string) => c.picks.find((p) => p.id === id);
  const order = [...c.picks.map((p) => p.id), ...c.ids.filter((id) => !pickOf(id))];
  const ordered = order.map((id) => c.items[c.ids.indexOf(id)]);
  const pair = c.items.length === 2;
  const avoid = c.rows.find((r) => r.key === "avoid");
  const priceNote = hasPrice ? <p className="mt-2 text-[14px] text-[#555c66]">가격은 조사일 기준이며 지금 판매가와 다를 수 있습니다.</p> : null;

  const blogs = c.blogSlugs.map((s) => posts.find((p) => p.slug === s)).filter((p) => !!p).slice(0, 2);
  const group = c.parent ?? c.slug;
  const related = all.filter((x) => x.slug !== c.slug);
  const near = related.filter((x) => x.slug === group || x.parent === group);
  const others = [...near, ...related.filter((x) => !near.includes(x) && x.kind === "group")].slice(0, 2);

  const base = getBaseUrl();
  const url = `${base}/compare/${c.slug}`;
  const images = c.items.flatMap((i) => (i.imageUrl ? [absoluteUrl(i.imageUrl)] : []));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: c.title,
        description: c.description,
        abstract: c.answer,
        ...(images.length ? { image: images } : {}),
        inLanguage: "ko-KR",
        datePublished: COMPARE_CHECKED_AT,
        dateModified: COMPARE_CHECKED_AT,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: "클린아이덱스", url: base },
        publisher: { "@type": "Organization", name: "클린아이덱스", url: base, logo: { "@type": "ImageObject", url: `${base}/brand/cleanidex-icon-192.png` } },
        citation: c.items.flatMap((i) => i.sources.map((s) => s.url)),
      },
      {
        "@type": "ItemList",
        name: c.shortTitle,
        itemListOrder: "https://schema.org/ItemListUnordered",
        itemListElement: c.items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, url: `${base}/products/${i.id}` })),
      },
      {
        "@type": "FAQPage",
        mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: base },
          { "@type": "ListItem", position: 2, name: "세정제 비교", item: `${base}/compare` },
          { "@type": "ListItem", position: 3, name: c.shortTitle, item: url },
        ],
      },
    ],
  };

  const detail = (i: CompareItem) => (
    <div className="pb-5">
      <dl className="space-y-2.5 bg-[#f4f5f6] p-4 text-[15px] leading-relaxed">
        <Fact label="좋은 점">{i.good}</Fact>
        <Fact label="아쉬운 점">{i.limit}</Fact>
        {avoid ? <Fact label={avoid.label}>{i.facts.avoid ?? UNKNOWN}</Fact> : null}
      </dl>
      <div className="mt-3 space-y-2">
        {i.canBuy ? <AffiliateBuyLink id={i.id} source={source} label="가격 확인하기" /> : null}
        {i.coupangUrl ? (
          <a href={i.coupangUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="flex min-h-[48px] items-center justify-center bg-[#0b57d0] text-[16px] font-bold text-white">
            쿠팡에서 가격 확인하기
          </a>
        ) : null}
        <Link href={`/products/${i.id}`} className="flex min-h-[48px] items-center justify-center border border-[#111] text-[16px] font-bold text-[#111] hover:bg-[#f4f5f6]">
          사용법 보기
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#111] break-keep">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <article className="mx-auto max-w-2xl px-5 pb-14 pt-3 sm:pt-8">
        <nav aria-label="현재 위치">
          <Link href="/compare" className="inline-flex min-h-[44px] items-center text-[15px] text-[#555c66] hover:underline">‹ 세정제 비교</Link>
        </nav>
        <header className="mb-6">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]">
            {c.shortTitle}
            {subtitle ? <span className="mt-1.5 block text-[15px] font-medium tracking-normal text-[#555c66]">{subtitle}</span> : null}
          </h1>
          <p className="mt-2.5 text-[18px] font-medium leading-normal text-[#222]">{brief.lead}</p>
          {c.items.some((i) => i.coupang) ? <p className="mt-2 text-[13px] text-[#555c66]">{COUPANG_PARTNERS_DISCLOSURE}</p> : null}
        </header>

        <section aria-label="제품 선택">
          {pair ? (
            <>
              <KeyTable
                photos={photos}
                caption={`${c.shortTitle} 핵심 비교`}
                items={c.items}
                rows={[{ label: "이럴 때", cell: (i) => <span className="font-bold text-[#0b57d0]">{pickOf(i.id)?.when}</span> }, ...keyRows]}
              />
              {priceNote}
              {c.items.some((i) => i.coupangUrl) ? (
                <div className="grid grid-cols-2 gap-4 pt-3">
                  {c.items.map((i) => (
                    <div key={i.id}>
                      {i.coupangUrl ? (
                        <a href={i.coupangUrl} target="_blank" rel="noopener noreferrer sponsored nofollow" className="flex min-h-[44px] items-center justify-center border border-[#0b57d0] text-[15px] font-bold text-[#0b57d0]">쿠팡에서 보기</a>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className="divide-y divide-[#d9dce0] border-y border-b-[#d9dce0] border-t-[#111] [border-top-width:2px]">
                {ordered.map((i) => (
                  <Fold
                    key={i.id}
                    title={
                      <span className="flex items-center gap-3.5 py-1">
                      {photos ? <ProductPhoto src={i.imageUrl} size={84} eager alt={i.name} /> : null}
                      <span className="block min-w-0">
                        <span className="block text-[15px] font-bold text-[#0b57d0]">{pickOf(i.id)?.when}</span>
                        <span className="mt-1 block text-[20px] font-bold leading-snug">{i.short}</span>
                        <span className="mt-0.5 block text-[16px] font-normal text-[#333]">{pickOf(i.id)?.why}</span>
                        <span className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[15px] font-semibold">
                          {keyRows.map((r) => (
                            <span key={r.label}><span className="font-normal text-[#555c66]">{r.label}</span> {r.cell(i)}</span>
                          ))}
                        </span>
                      </span>
                      </span>
                    }
                  >
                    {detail(i)}
                  </Fold>
                ))}
              </div>
              {priceNote}
            </>
          )}
        </section>

        <p className="my-6 bg-[#fdeeee] px-4 py-3.5 text-[15px] leading-relaxed text-[#222]">
          <b className="text-[#b42318]">주의</b> {c.caution}
          {brief.warn ? ` ${brief.warn}` : ""}
        </p>

        <section aria-label="더 보기" className="divide-y divide-[#d9dce0] border-y border-[#d9dce0]">
          {pair ? (
            <Fold title="좋은 점·아쉬운 점" toggle>
              {c.items.map((i) => (
                <div key={i.id}>
                  <h3 className="mb-2 text-[17px] font-bold">{i.short}</h3>
                  {detail(i)}
                </div>
              ))}
            </Fold>
          ) : null}
          <Fold title="전체 비교표" toggle>
            <div className="pb-6 pt-1">
              <FullTable caption={`${c.shortTitle} 항목별 비교표`} items={c.items} rows={allRows} photos={photos} />
              {priceNote}
              {sameRows.length ? (
                <div className="mt-6 border border-[#c9ced4]">
                  <h3 className="bg-[#e9ecf0] px-3 py-2 text-[15px] font-bold">모두 같은 점</h3>
                  <dl className="divide-y divide-[#e1e4e8]">
                    {sameRows.map((r) => (
                      <div key={r.key} className="flex gap-3 px-3 py-2.5">
                        <dt className="w-[36%] shrink-0 text-[14px] leading-6 text-[#444b55]">{r.label}</dt>
                        <dd className="text-[16px] font-medium leading-6">{c.items[0].facts[r.key] ?? UNKNOWN}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
              {c.note ? <p className="mt-4 text-[14px] leading-relaxed text-[#555c66]">※ {c.note}</p> : null}
            </div>
          </Fold>
        </section>

        <section className="mt-10">
          <h2 className="border-b-2 border-[#111] pb-2.5 text-[20px] font-bold">자주 묻는 질문</h2>
          <div className="divide-y divide-[#c9ced4]">
            {c.faq.map((f) => (
              <div key={f.q} className="py-5">
                <h3 className="flex gap-2.5 text-[17px] font-bold leading-snug">
                  <span aria-hidden className="w-4 shrink-0 text-[#0b57d0]">Q</span>
                  {f.q}
                </h3>
                <div className="mt-3 flex gap-2.5 bg-[#f4f5f6] px-3 py-3 text-[16px] leading-[1.7] text-[#333] sm:ml-6">
                  <span aria-hidden className="shrink-0 font-bold text-[#555c66]">A</span>
                  <p><Answer text={f.a} /></p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="출처" className="border-y border-[#d9dce0]">
          <Fold title="비교 기준과 출처" toggle>
            <div className="pb-6 text-[14px] leading-relaxed text-[#444]">
              <p className="mb-3 text-[15px] text-[#222]">{c.answer}</p>
              <p>제조사 안내, 물질안전보건자료, 초록누리 신고 내용을 정리했습니다. 직접 시험하지 않았기 때문에 세정력 순위는 매기지 않았습니다. 제품이 바뀔 수 있으니 쓰기 전에 가지고 있는 제품의 라벨을 확인하세요.</p>
              <p className="mt-2">자료 확인일 <time dateTime={COMPARE_CHECKED_AT}>{COMPARE_CHECKED_AT}</time></p>
              {credits.length ? <p className="mt-1">제품 사진: {credits.join(", ")}</p> : null}
              <ul className="mt-3 space-y-2">
                {c.items.map((i) => i.sources.length ? (
                  <li key={i.id}><b>{i.short}</b>: <SourceLinks sources={i.sources} /></li>
                ) : null)}
              </ul>
            </div>
          </Fold>
        </section>

        {others.length ? (
          <section className="mt-10">
            <h2 className="mb-2 text-[18px] font-bold">다른 비교</h2>
            <CompareLinks items={others} plain />
          </section>
        ) : null}
        {blogs.length ? (
          <section className="mt-8">
            <h2 className="border-b border-[#d9dce0] pb-2 text-[18px] font-bold">함께 읽을 글</h2>
            <ul className="divide-y divide-[#d9dce0] border-b border-[#d9dce0]">
              {blogs.map((b) => (
                <li key={b.slug}>
                  <Link href={eduBlogPath(resolveEduBlogCanonicalSlug(b.slug))} className="block py-3.5 text-[16px] hover:underline">{b.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </div>
  );
}
