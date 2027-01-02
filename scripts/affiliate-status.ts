import path from "path";

// 블로그 글별 추천 제품 점검 (읽기 전용)
process.loadEnvFile(path.join(process.cwd(), ".env.local"));

async function main() {
  const { createServiceSupabase } = await import("../lib/supabase-server");
  const { listAdminCatalogProducts } = await import("../lib/knowledge-hub/product-catalog");
  const { buildBlogPick, splitBodyForPick } = await import("../lib/affiliate/blog-picks");
  const { pickSupplySlots } = await import("../lib/affiliate/supply-slots");
  const { isBotUserAgent } = await import("../lib/affiliate/click-filter");
  const sb = createServiceSupabase();
  const { data: sales } = await sb.from("cleaning_product_sales").select("product_id,sales_url");
  const map = new Map((sales ?? []).map((s) => [s.product_id, s.sales_url]));
  const all = (await listAdminCatalogProducts()).map((p) => ({ ...p, salesUrl: map.get(p.id) ?? null }));
  const { data } = await sb.from("posts").select("slug,title,body,product_ids").eq("source_type", "edu_blog");
  let n = 0, sup = 0;
  for (const p of data ?? []) {
    const pick = buildBlogPick(p.title, all, p.product_ids ?? []);
    const s = pickSupplySlots(p.title, p.body ?? "", () => true);
    if (s.length) sup++;
    if (!pick) continue;
    n++;
    console.log(p.slug, "|", pick.heading, "|", pick.id, "|", !!splitBodyForPick(p.body ?? ""), "|", s.map((x) => x.name).join(","));
  }
  console.log({ posts: data?.length, picks: n, supplies: sup });
  const { data: clicks } = await sb.from("product_sales_clicks").select("user_agent").gte("created_at", "2026-12-03").limit(1000);
  console.log({ clicks: clicks?.length, bots: clicks?.filter((c) => isBotUserAgent(c.user_agent)).length });
}
main();
