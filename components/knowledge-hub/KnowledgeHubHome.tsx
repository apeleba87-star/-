import Link from "next/link";
import { Beaker, ChevronRight, Droplets, MessageCircleQuestion, Wrench } from "lucide-react";

/**
 * 현장 실무자용 홈 — 오염·제품·장비 입구.
 * 허브(재질·장소·견적 등)는 메뉴/홈에서 숨김.
 */
export default function KnowledgeHubHome() {
  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <section className="mx-auto max-w-lg px-4 pb-16 pt-10 sm:max-w-3xl sm:pb-20 sm:pt-14 lg:max-w-5xl">
        <p className="text-[13px] font-semibold text-[#8b95a1]">현장용 세정 약품·장비 인덱스</p>
        <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight tracking-tight text-[#191f28] sm:text-4xl">
          이 오염에
          <br className="sm:hidden" /> 무슨 약 쓰지?
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#8b95a1] sm:text-base">
          오염으로 찾거나, 약품·장비명으로 찾으세요. 도착은 쓸 제품과 장비입니다.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2 sm:gap-3">
          <Link
            href="/pollution"
            className={`flex min-h-[52px] items-center justify-center rounded-2xl bg-[#3182f6] px-4 text-[15px] font-bold text-white transition hover:bg-[#1b64da] active:scale-[0.99] sm:min-h-[56px]`}
          >
            오염으로 찾기
          </Link>
          <Link
            href="/products"
            className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#e5e8eb] bg-white px-4 text-[15px] font-bold text-[#191f28] transition hover:bg-[#f9fafb] active:scale-[0.99] sm:min-h-[56px]"
          >
            제품·약품 찾기
          </Link>
        </div>

        <nav className="mt-8 overflow-hidden rounded-2xl bg-white" aria-label="주요 찾기">
          <HomeRow
            href="/pollution"
            title="오염"
            desc="요석 · 석회 · 니코틴 · 분진"
            Icon={Droplets}
          />
          <HomeRow
            href="/products"
            title="제품"
            desc="세정제 · 희석 · pH · 사용법"
            Icon={Beaker}
          />
          <HomeRow
            href="/equipment"
            title="장비"
            desc="청소기 · 고압 · 기종별 스펙"
            Icon={Wrench}
            last={false}
          />
          <HomeRow
            href="/questions"
            title="질문"
            desc="현장에서 막히면"
            Icon={MessageCircleQuestion}
            last
          />
        </nav>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[14px] font-semibold text-[#4e5968]">
          <Link href="/blog" className="underline-offset-2 hover:text-[#191f28] hover:underline">
            블로그
          </Link>
          <span className="text-[#e5e8eb]" aria-hidden>
            |
          </span>
          <Link href="/ai-blog" className="underline-offset-2 hover:text-[#191f28] hover:underline">
            AI 블로그
          </Link>
        </div>

        {/* 웹: 오염 | 제품 자주 찾기 힌트 */}
        <div className="mt-10 hidden gap-4 lg:grid lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl bg-white">
            <p className="border-b border-[#e5e8eb] px-4 py-3 text-[14px] font-extrabold text-[#191f28]">
              자주 찾는 오염
            </p>
            <ul className="divide-y divide-[#e5e8eb] text-[14px]">
              <QuickLink href="/pollution" label="변기 요석" hint="산성 계열" />
              <QuickLink href="/pollution" label="창틀 석회" hint="유리·샷시" />
              <QuickLink href="/pollution" label="천장 니코틴" hint="알칼리·박리" />
              <QuickLink href="/pollution" label="공사 분진" hint="건식 후 습식" last />
            </ul>
          </div>
          <div className="overflow-hidden rounded-2xl bg-white">
            <p className="border-b border-[#e5e8eb] px-4 py-3 text-[14px] font-extrabold text-[#191f28]">
              자주 찾는 제품
            </p>
            <ul className="divide-y divide-[#e5e8eb] text-[14px]">
              <QuickLink href="/products/kiehl-sanikal" label="Kiehl Sanikal" hint="산성 · 요석" />
              <QuickLink href="/products/kiehl-kallinex" label="Kiehl Kallinex" hint="석회·요석" />
              <QuickLink href="/products/pb-1" label="PB-1" hint="찌든 때" />
              <QuickLink href="/equipment" label="장비 전체 보기" hint="기종·스펙" last />
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}

function HomeRow({
  href,
  title,
  desc,
  Icon,
  last = false,
}: {
  href: string;
  title: string;
  desc: string;
  Icon: typeof Droplets;
  last?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#f9fafb] active:bg-[#f2f4f6] ${
        last ? "" : "border-b border-[#e5e8eb]"
      }`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f2f4f6] text-[#4e5968]">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[16px] font-bold tracking-tight text-[#191f28]">{title}</span>
        <span className="mt-0.5 block text-[13px] text-[#8b95a1]">{desc}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[#b0b8c1]" aria-hidden />
    </Link>
  );
}

function QuickLink({
  href,
  label,
  hint,
  last = false,
}: {
  href: string;
  label: string;
  hint: string;
  last?: boolean;
}) {
  return (
    <li className={last ? "" : undefined}>
      <Link
        href={href}
        className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#f9fafb]"
      >
        <span>
          <span className="block font-bold text-[#191f28]">{label}</span>
          <span className="text-[13px] text-[#8b95a1]">{hint}</span>
        </span>
        <ChevronRight className="h-4 w-4 text-[#b0b8c1]" aria-hidden />
      </Link>
    </li>
  );
}
