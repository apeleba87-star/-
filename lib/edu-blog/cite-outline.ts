/** 블로그 본문에서 AI·검색 인용용 한눈에 보기 블록을 뽑는다. */

export type EduBlogFaqItem = { q: string; a: string };

export type EduBlogCiteOutline = {
  answer: string | null;
  steps: string[];
  donts: string[];
  faqs: EduBlogFaqItem[];
};

const STEP_HEADING = /(사용법|사용 순서|하는 방법|제거 방법|청소 방법|기본 사용)/;
const DONT_HEADING = /(주의|금지|하면 안|섞으면 안|혼합)/;
const FAQ_HEADING = /(자주 묻는|FAQ)/i;

function stripMd(value: string): string {
  return value
    .replace(/!\[[^\]]*]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function headingText(line: string): string | null {
  const m = /^(#{2,3})\s+(.+)$/.exec(line.trim());
  return m ? stripMd(m[2]) : null;
}

function listItem(line: string): string | null {
  const m = /^\s*(?:[-*]|\d+[.)])\s+(.+)$/.exec(line);
  return m ? stripMd(m[1]) : null;
}

function isListDump(text: string): boolean {
  if (!text) return false;
  if (/^[-*]\s/.test(text)) return true;
  return (text.match(/\s-\s/g) ?? []).length >= 2;
}

function firstQuote(body: string): string | null {
  const keyed = /핵심 한 줄\s*([^\n]+)/.exec(body);
  if (keyed?.[1]) {
    const text = stripMd(keyed[1]);
    if (text) return text;
  }
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith(">")) continue;
    const text = stripMd(line.replace(/^>\s*/, ""));
    if (text) return text;
  }
  return null;
}

function firstParagraph(body: string): string | null {
  const chunks = body.split(/\n{2,}/);
  for (const chunk of chunks) {
    const text = stripMd(chunk);
    if (text.length >= 24 && !text.startsWith("#") && !isListDump(text)) return text.slice(0, 180);
  }
  return null;
}

/** 마크다운 본문 → 인용 요약. 본문이 비면 excerpt만 쓴다. */
export function parseEduBlogCiteOutline(
  body: string | null | undefined,
  excerpt?: string | null,
): EduBlogCiteOutline {
  const source = (body ?? "").trim();
  const excerptText = stripMd(excerpt ?? "");
  const quoted = firstQuote(source);
  const paragraph = firstParagraph(source);
  const rawAnswer =
    quoted ||
    (isListDump(excerptText) ? null : excerptText) ||
    paragraph ||
    null;
  const answer = rawAnswer ? rawAnswer.slice(0, 180).trim() : null;

  const steps: string[] = [];
  const donts: string[] = [];
  const faqs: EduBlogFaqItem[] = [];

  let section: "steps" | "donts" | "faq" | null = null;
  let faqQ: string | null = null;
  const faqA: string[] = [];

  const flushFaq = () => {
    if (faqQ && faqA.length) {
      faqs.push({ q: faqQ, a: faqA.join(" ").slice(0, 400) });
    }
    faqQ = null;
    faqA.length = 0;
  };

  for (const raw of source.split(/\r?\n/)) {
    const heading = headingText(raw);
    if (heading) {
      flushFaq();
      if (FAQ_HEADING.test(heading)) {
        section = "faq";
        continue;
      }
      if (section === "faq") {
        faqQ = heading.replace(/^(Q\.|질문[:：]?)\s*/i, "");
        continue;
      }
      if (DONT_HEADING.test(heading)) section = "donts";
      else if (STEP_HEADING.test(heading)) section = "steps";
      else section = null;
      continue;
    }

    if (section === "faq") {
      const qLine = /^(?:###\s*)?(?:Q\.|질문[:：]?)\s*(.+)$/i.exec(raw.trim());
      if (qLine) {
        flushFaq();
        faqQ = stripMd(qLine[1]);
        continue;
      }
      if (faqQ) {
        const aLine = stripMd(raw.replace(/^(?:A\.|답[:：]?)\s*/i, ""));
        if (aLine) faqA.push(aLine);
      }
      continue;
    }

    const item = listItem(raw);
    if (!item) continue;
    if (section === "donts" && donts.length < 6) donts.push(item);
    if (section === "steps" && steps.length < 8) steps.push(item);
  }
  flushFaq();

  return {
    answer,
    steps,
    donts,
    faqs: faqs.slice(0, 6),
  };
}

export function buildEduBlogJsonLd(opts: {
  title: string;
  description: string;
  url: string;
  publishedAt: string;
  updatedAt: string;
  outline: EduBlogCiteOutline;
}): Record<string, unknown> {
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      headline: opts.title,
      description: opts.description,
      datePublished: opts.publishedAt,
      dateModified: opts.updatedAt,
      inLanguage: "ko-KR",
      mainEntityOfPage: opts.url,
      author: { "@type": "Organization", name: "클린아이덱스" },
      publisher: { "@type": "Organization", name: "클린아이덱스" },
    },
  ];

  if (opts.outline.steps.length >= 2) {
    graph.push({
      "@type": "HowTo",
      name: opts.title,
      description: opts.outline.answer ?? opts.description,
      step: opts.outline.steps.map((text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        text,
      })),
    });
  }

  if (opts.outline.faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: opts.outline.faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}
