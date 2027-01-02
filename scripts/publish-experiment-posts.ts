import fs from "fs";
import path from "path";

// 실험팀 원고 발행. 기본은 점검만 하고 --apply 일 때만 저장한다.
process.loadEnvFile(path.join(process.cwd(), ".env.local"));

type Draft = {
  file: string;
  slug: string;
  title: string;
  excerpt: string;
  edu_intent: string;
  product_ids: string[];
  next_slug: string;
  related_slugs: string[];
};

const CITRIC = "구연산-사용방법-총정리";
const DRAFTS: Draft[] = [
  {
    file: "citric-acid-rewrite.md",
    slug: CITRIC,
    title: "구연산 사용방법: 욕실 물때 지우는 희석 비율과 순서",
    excerpt:
      "욕실 물때는 물 1L에 구연산 20~50g을 녹여 뿌리고, 불린 뒤 문질러 헹굽니다. 농도 고르는 법과 쓰면 안 되는 재질을 정리했습니다.",
    edu_intent: "how-to",
    product_ids: ["kiehl-powerfix-gel", "kiehl-santex", "kiehl-kallinex"],
    next_slug: "구연산 청소 사용법",
    related_slugs: ["베이킹소다 청소 활용법 총정리"],
  },
  {
    file: "condensation-cleaning.md",
    slug: "창문-결로-청소-방법",
    title: "창문 결로 청소 방법: 물기 제거부터 창틀 건조까지 순서",
    excerpt:
      "창문 결로는 위에서 아래로 물기를 걷고, 창틀 홈의 먼지와 고인 물을 치운 뒤 완전히 말립니다. 매일 하는 관리와 주 1회 청소 순서를 정리했습니다.",
    edu_intent: "how-to",
    product_ids: ["kiehl-glasking"],
    next_slug: "guide-8bab8d50",
    related_slugs: ["곰팡이-생기는-습도는-몇-일까-실내-적정-습도와-예방-방법-총정리"],
  },
];

const dir = path.join(process.cwd(), "docs", "drafts");

async function main() {
  const apply = process.argv.includes("--apply");
  const { createServiceSupabase } = await import("../lib/supabase-server");
  const { parseEduBlogCiteOutline } = await import("../lib/edu-blog/cite-outline");
  const sb = createServiceSupabase();
  const secret = process.env.EDU_BLOG_INGEST_SECRET?.trim();

  for (const { file, ...d } of DRAFTS) {
    const body = fs.readFileSync(path.join(dir, file), "utf8").replace(/\r/g, "").split("-->")[1].trim();
    const o = parseEduBlogCiteOutline(body, d.excerpt);
    console.log(d.slug, { chars: body.length, steps: o.steps.length, donts: o.donts.length, faqs: o.faqs.length });
    if (body.length < 2500 || body.length > 4000) throw new Error("length out of range");
    if (!apply) continue;

    const { data: existing, error } = await sb
      .from("posts")
      .select("*")
      .eq("source_type", "edu_blog")
      .eq("slug", d.slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    const backup = path.join(dir, `${file}.backup.json`);
    if (existing && !fs.existsSync(backup)) fs.writeFileSync(backup, JSON.stringify(existing, null, 2));

    if (secret) {
      const res = await fetch("https://www.cleanidex.co.kr/api/ingest/edu-blog/posts", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
        body: JSON.stringify({ ...d, body, publish: true }),
      });
      if (res.ok) {
        console.log("api", await res.text());
        continue;
      }
      console.log("api failed", res.status);
    }

    const now = new Date().toISOString();
    const row = { ...d, body, updated_at: now };
    const r = existing
      ? await sb.from("posts").update(row).eq("id", existing.id).select("id")
      : await sb
          .from("posts")
          .insert({
            ...row,
            source_type: "edu_blog",
            source_ref: d.slug,
            category_id: null,
            newsletter_include: false,
            is_private: false,
            published_at: now,
          })
          .select("id");
    if (r.error || !r.data?.length) throw new Error(r.error?.message ?? "not saved");
    console.log("db saved", r.data[0].id);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : "failed");
  process.exit(1);
});
