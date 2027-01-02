import fs from "fs";
import path from "path";

// 구매 전 가이드 원고 발행. 기본은 점검만 하고 --apply 일 때만 저장한다. 기존 슬러그는 덮어쓰지 않는다.
process.loadEnvFile(path.join(process.cwd(), ".env.local"));

type Draft = {
  file: string;
  minChars: number;
  maxChars: number;
  slug: string;
  title: string;
  excerpt: string;
  edu_intent: string;
  product_ids: string[];
  next_slug: string;
  related_slugs: string[];
};

const DRAFTS: Draft[] = [
  {
    file: "urine-scale-remover-picks.md",
    minChars: 2200,
    maxChars: 3500,
    slug: "요석-제거제-추천",
    title: "요석 제거제 추천: 변기·소변기·욕실 용도별로 고르는 기준",
    excerpt:
      "요석 제거제는 닦을 범위와 제형, 사용 방식에 맞춰 고릅니다. S크린, 스틱스, 뉴 프라임엑센트의 용도와 사용법을 제품 정보 기준으로 비교했습니다.",
    edu_intent: "compare",
    product_ids: ["taeyoung-s-clean", "betco-stix", "toiler-new-prime-accent"],
    next_slug: "화장실 변기 요석이 생기는 이유",
    related_slugs: ["guide-1f335215", "화장실-지린내-냄새-제거-방법", "guide-4e051d54"],
  },
  {
    file: "daiso-remover-next-step.md",
    minChars: 2500,
    maxChars: 4000,
    slug: "다이소-제거제로-안-될-때",
    title: "다이소 제거제로 안 될 때: 원인 확인부터 전용 제품 고르는 순서",
    excerpt:
      "다이소 같은 매장 제거제로 때가 안 지워지면 오염 종류와 세제 성질, 표면 손상 여부를 먼저 확인합니다. 전용 제품으로 넘어갈 시점과 고르는 법을 정리했습니다.",
    edu_intent: "how-to",
    product_ids: ["toiler-new-prime-accent", "betco-stix", "pb-1"],
    next_slug: "guide-7d81a47b",
    related_slugs: ["guide-10c28ceb", "guide-f52d1a47", "식당-주방-청소에는-왜-알칼리성-세제를-사용할까요"],
  },
];

const dir = path.join(process.cwd(), "docs", "drafts");

async function main() {
  const apply = process.argv.includes("--apply");
  const { createServiceSupabase } = await import("../lib/supabase-server");
  const { parseEduBlogCiteOutline } = await import("../lib/edu-blog/cite-outline");
  const sb = createServiceSupabase();
  const secret = process.env.EDU_BLOG_INGEST_SECRET?.trim();

  const assertNewSlug = async (slug: string) => {
    const { data, error } = await sb.from("posts").select("id").eq("slug", slug).limit(1);
    if (error) throw new Error(error.message);
    if (data?.length) throw new Error(`slug already exists, refusing to overwrite: ${slug}`);
  };

  // 하나라도 문제가 있으면 아무것도 저장하지 않도록 먼저 전부 점검한다.
  const ready: { d: Omit<Draft, "file" | "minChars" | "maxChars">; body: string }[] = [];
  for (const { file, minChars, maxChars, ...d } of DRAFTS) {
    const raw = fs.readFileSync(path.join(dir, file), "utf8").replace(/\r/g, "");
    const end = raw.indexOf("-->");
    if (!raw.startsWith("<!--") || end < 0) throw new Error(`${file}: missing header comment`);
    const body = raw.slice(end + 3).trim();
    const o = parseEduBlogCiteOutline(body, d.excerpt);
    console.log(d.slug, { chars: body.length, steps: o.steps.length, donts: o.donts.length, faqs: o.faqs.length });
    const stray = o.faqs.filter((f) => !body.includes(`### ${f.q}`)).map((f) => f.q);
    if (stray.length) console.warn(`${file}: parsed as FAQ but not a ### question: ${stray.join(", ")}`);
    if (body.length < minChars || body.length > maxChars) {
      throw new Error(`${file}: length out of range (${minChars}-${maxChars})`);
    }
    if (o.steps.length < 4 || !o.donts.length || !o.faqs.length) throw new Error(`${file}: outline incomplete`);
    if (d.product_ids.length < 1 || d.product_ids.length > 3) throw new Error(`${file}: need 1-3 product_ids`);
    await assertNewSlug(d.slug);

    const links = [d.next_slug, ...d.related_slugs];
    const { data: linked, error } = await sb
      .from("posts")
      .select("slug")
      .eq("source_type", "edu_blog")
      .in("slug", links);
    if (error) throw new Error(error.message);
    const found = new Set((linked ?? []).map((r) => r.slug));
    const missing = links.filter((s) => !found.has(s));
    if (missing.length) throw new Error(`${file}: unknown linked slugs: ${missing.join(", ")}`);

    ready.push({ d, body });
  }
  if (!apply) return;

  for (const { d, body } of ready) {
    // ingest API는 upsert라서 보내기 직전에 다시 확인한다.
    await assertNewSlug(d.slug);

    if (secret) {
      const res = await fetch("https://www.cleanidex.co.kr/api/ingest/edu-blog/posts", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
        body: JSON.stringify({ ...d, body, publish: true }),
      });
      if (res.ok) {
        const text = await res.text();
        console.log("api", text);
        if ((JSON.parse(text) as { created?: boolean }).created === false) {
          throw new Error(`api updated an existing post: ${d.slug}`);
        }
        continue;
      }
      console.log("api failed", res.status);
      await assertNewSlug(d.slug);
    }

    const now = new Date().toISOString();
    const r = await sb
      .from("posts")
      .insert({
        ...d,
        body,
        updated_at: now,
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
