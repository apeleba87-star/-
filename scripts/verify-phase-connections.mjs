import fs from "fs";
import path from "path";

const root = process.cwd();
const checks = [];
function ok(name, pass, detail = "") {
  checks.push({ name, pass: !!pass, detail });
}

const routes = [
  "app/page.tsx",
  "app/products/page.tsx",
  "app/products/[id]/page.tsx",
  "app/equipment/page.tsx",
  "app/equipment/[id]/page.tsx",
  "app/pollution/page.tsx",
  "app/pollution/[id]/page.tsx",
  "app/blog/page.tsx",
  "app/blog/[slug]/page.tsx",
  "app/questions/page.tsx",
  "app/contact/page.tsx",
  "app/go/buy/[id]/route.ts",
  "app/go/p/[id]/route.ts",
  "app/ai-blog/page.tsx",
];
for (const r of routes) ok(`route ${r}`, fs.existsSync(path.join(root, r)));

const nav = fs.readFileSync("lib/site/public-primary-nav.ts", "utf8");
for (const label of ["홈", "제품", "장비", "오염", "블로그", "질문", "AI 블로그"]) {
  ok(`nav has ${label}`, nav.includes(`label: "${label}"`));
}
ok("nav no tenders", !nav.includes("/tenders"));
ok("nav no practice href", !nav.includes('href: "/practice"'));

const buyPath = fs.readFileSync("lib/knowledge-hub/product-buy-path.ts", "utf8");
ok(
  "productBuyTrackPath",
  buyPath.includes("productBuyTrackPath") && buyPath.includes("/go/buy/"),
);
const buySales = fs.readFileSync("lib/knowledge-hub/product-sales.ts", "utf8");
ok("product-sales reexports buy path", buySales.includes("product-buy-path"));

const goBuy = fs.readFileSync("app/go/buy/[id]/route.ts", "utf8");
ok("go/buy logs click", goBuy.includes("logProductSalesClick"));
ok("go/buy no /services fallback", !goBuy.includes("/services"));
ok("go/buy products fallback", goBuy.includes("/products"));

const goP = fs.readFileSync("app/go/p/[id]/route.ts", "utf8");
ok("go/p no /services fallback", !goP.includes("/services"));

const save = fs.readFileSync("lib/edu-blog/save-post.ts", "utf8");
ok(
  "publish requires products",
  save.includes("product_ids") && save.includes("발행하려면"),
);

for (const f of [
  "components/knowledge-hub/ExploreNextList.tsx",
  "components/knowledge-hub/KnowledgeHubHome.tsx",
  "lib/analytics/gtag.ts",
  "lib/analytics/visitor-ids.ts",
]) {
  ok(`file ${f}`, fs.existsSync(f));
}

const home = fs.readFileSync("components/knowledge-hub/KnowledgeHubHome.tsx", "utf8");
ok("home pollution", home.includes('href="/pollution"'));
ok("home products", home.includes('href="/products"'));
ok("home equipment", home.includes('href="/equipment"'));
ok("home questions", home.includes('href="/questions"'));

const productDetail = fs.readFileSync(
  "components/knowledge-hub/ProductDetailView.tsx",
  "utf8",
);
ok("product ExploreNextList", productDetail.includes("ExploreNextList"));
ok("product purchase bar", productDetail.includes("ProductPurchaseBar"));
ok("product supply contact", productDetail.includes("topic=supply"));

const equipmentDetail = fs.readFileSync(
  "components/knowledge-hub/EquipmentDetailView.tsx",
  "utf8",
);
ok("equipment ExploreNextList", equipmentDetail.includes("ExploreNextList"));

const pollutionPage = fs.readFileSync("app/pollution/[id]/page.tsx", "utf8");
ok("pollution products list", pollutionPage.includes("이 오염에 쓸 제품"));
ok("pollution field contact", pollutionPage.includes("topic=field"));

const contact = fs.readFileSync("app/contact/page.tsx", "utf8");
ok("contact supply", contact.includes("supply"));
ok("contact field", contact.includes("field"));

const blogProducts = fs.readFileSync("components/edu-blog/EduBlogProducts.tsx", "utf8");
ok("blog buy track", blogProducts.includes('blog_product'));
ok("blog productBuyTrackPath", blogProducts.includes("productBuyTrackPath"));

const purchaseBar = fs.readFileSync(
  "components/knowledge-hub/ProductPurchaseBar.tsx",
  "utf8",
);
ok("purchase ensureVisitorCookies", purchaseBar.includes("ensureVisitorCookies"));
ok("purchase trackProductBuyClick", purchaseBar.includes("trackProductBuyClick"));

const fail = checks.filter((c) => !c.pass);
console.log(
  JSON.stringify(
    { total: checks.length, pass: checks.length - fail.length, fail },
    null,
    2,
  ),
);
process.exit(fail.length ? 1 : 0);
