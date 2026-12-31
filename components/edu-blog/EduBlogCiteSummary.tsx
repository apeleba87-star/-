import type { EduBlogCiteOutline } from "@/lib/edu-blog/cite-outline";

export default function EduBlogCiteSummary({ outline }: { outline: EduBlogCiteOutline }) {
  if (!outline.answer && !outline.steps.length && !outline.donts.length) return null;

  return (
    <section
      aria-labelledby="edu-blog-cite-heading"
      className="mt-6 rounded-2xl border border-[#d6e8ff] bg-[#f4f9ff] px-4 py-4 sm:px-5"
    >
      <h2 id="edu-blog-cite-heading" className="text-sm font-black tracking-tight text-[#1b64da]">
        한눈에 보기
      </h2>
      {outline.answer ? (
        <p className="mt-2 text-[15px] font-semibold leading-7 text-slate-800">{outline.answer}</p>
      ) : null}
      {outline.steps.length ? (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-500">순서</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-6 text-slate-700">
            {outline.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      ) : null}
      {outline.donts.length ? (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-500">하면 안 되는 것</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
            {outline.donts.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
