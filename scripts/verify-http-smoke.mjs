const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:3001";

const paths = [
  "/",
  "/products",
  "/equipment",
  "/pollution",
  "/blog",
  "/questions",
  "/contact",
  "/ai-blog",
  "/contact?topic=supply&product=kiehl-sanikal",
  "/contact?topic=field&pollution=urine-scale",
];

async function check(path) {
  const url = BASE + path;
  const started = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { Accept: "text/html" },
    });
    const text = await res.text();
    const bodyOk =
      res.status >= 400
        ? false
        : !/Application error|Internal Server Error|__NEXT_DATA__.*"err"/i.test(text);
    return {
      path,
      status: res.status,
      ms: Date.now() - started,
      bytes: text.length,
      bodyOk,
      location: res.headers.get("location"),
    };
  } catch (e) {
    return {
      path,
      status: -1,
      ms: Date.now() - started,
      bytes: 0,
      bodyOk: false,
      error: String(e?.message || e),
    };
  }
}

const results = [];
for (const p of paths) {
  results.push(await check(p));
}

// Discover product / pollution / equipment / blog detail from listing HTML
async function firstHref(listPath, re) {
  const res = await fetch(BASE + listPath, { headers: { Accept: "text/html" } });
  const html = await res.text();
  const m = html.match(re);
  return m ? m[1] : null;
}

const productHref = await firstHref("/products", /href="(\/products\/[^"#?]+)"/);
const equipmentHref = await firstHref("/equipment", /href="(\/equipment\/[^"#?]+)"/);
const pollutionHref = await firstHref("/pollution", /href="(\/pollution\/[^"#?]+)"/);
const blogHref = await firstHref("/blog", /href="(\/blog\/[^"#?/]+)"/);

for (const href of [productHref, equipmentHref, pollutionHref, blogHref]) {
  if (!href) {
    results.push({
      path: href || "(missing detail)",
      status: -1,
      bodyOk: false,
      error: "could not discover detail href",
    });
    continue;
  }
  results.push(await check(href));
}

// Buy redirect for discovered product (or known id)
const buyId = productHref?.split("/").pop() || "kiehl-sanikal";
const buy = await check(`/go/buy/${encodeURIComponent(buyId)}?from=smoke_test`);
results.push({ ...buy, note: "buy redirect expected 302" });

const fail = results.filter((r) => {
  if (r.path?.startsWith("/go/buy")) {
    return !(r.status === 302 || r.status === 307 || r.status === 200);
  }
  return r.status < 200 || r.status >= 400 || r.bodyOk === false;
});

console.log(JSON.stringify({ base: BASE, results, fail }, null, 2));
process.exit(fail.length ? 1 : 0);
