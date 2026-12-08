const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:3001";

async function html(path) {
  const res = await fetch(BASE + path, { headers: { Accept: "text/html" } });
  const text = await res.text();
  return { status: res.status, text };
}

function has(text, re) {
  return re.test(text);
}

const checks = [];
function ok(name, pass, detail = "") {
  checks.push({ name, pass: !!pass, detail });
}

const home = await html("/");
ok("home 200", home.status === 200);
ok("home pollution CTA", has(home.text, /href="\/pollution"/));
ok("home products CTA", has(home.text, /href="\/products"/));
ok("home equipment", has(home.text, /href="\/equipment"/));
ok("home questions", has(home.text, /href="\/questions"/));
ok("home nav products", has(home.text, />제품</) || has(home.text, /제품<\/span>/));

const products = await html("/products");
const productMatch = products.text.match(/href="(\/products\/[^"#?]+)"/);
ok("products list has detail", !!productMatch, productMatch?.[1] || "");

const productPath = productMatch?.[1] || "/products/kiehl-sanikal";
const product = await html(productPath);
ok("product detail 200", product.status === 200, productPath);
ok(
  "product explore or related",
  has(product.text, /이어서 확인|관련 오염|관련 장비|탐색하기|질문/),
);
ok(
  "product buy or preparing",
  has(product.text, /구매하기|상품 준비중|입점·대량 문의|go\/buy/),
);

const pollution = await html("/pollution/limescale");
ok("pollution 200", pollution.status === 200);
ok("pollution products block", has(pollution.text, /이 오염에 쓸 제품/));
ok("pollution equipment block", has(pollution.text, /이 오염에 쓸 장비/));
ok("pollution field contact", has(pollution.text, /topic=field/));
ok("pollution product links", has(pollution.text, /href="\/products\//));

const equipment = await html("/equipment/wet-vac");
ok("equipment 200", equipment.status === 200);
ok(
  "equipment explore",
  has(equipment.text, /이어서 확인|관련 제품|탐색하기|질문/),
);

const blog = await html("/blog/guide-7e236d97");
ok("blog 200", blog.status === 200);
ok(
  "blog products section or content",
  has(blog.text, /맞는 제품|product|구매|세정/),
);

const contact = await html("/contact?topic=supply&product=kiehl-sanikal");
ok("contact supply context", has(contact.text, /입점·대량 문의/));
ok("contact product context", has(contact.text, /kiehl-sanikal/));

// Find a product with buy track path in HTML if any
const buyInProduct = product.text.match(/href="(\/go\/buy\/[^"]+)"/);
if (buyInProduct) {
  const buyRes = await fetch(BASE + buyInProduct[1].replace(/&amp;/g, "&"), {
    redirect: "manual",
  });
  ok(
    "buy CTA redirects",
    buyRes.status === 302 || buyRes.status === 307,
    `${buyRes.status} -> ${buyRes.headers.get("location")}`,
  );
} else {
  ok("buy CTA absent ok (preparing)", true, "no sales link on sampled product");
}

const fail = checks.filter((c) => !c.pass);
console.log(JSON.stringify({ total: checks.length, pass: checks.length - fail.length, fail, checks }, null, 2));
process.exit(fail.length ? 1 : 0);
