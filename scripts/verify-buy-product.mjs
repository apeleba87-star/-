const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:3001";
const id = process.argv[2] || "kiehl-graset";
const res = await fetch(`${BASE}/products/${id}`);
const html = await res.text();
const checks = {
  id,
  status: res.status,
  hasGoBuy: html.includes(`/go/buy/${id}`) || html.includes(`/go/buy/${encodeURIComponent(id)}`),
  hasBuyLabel: /구매하기|구매/.test(html),
  hasExplore: /이어서 확인|탐색하기|관련/.test(html),
  hasPreparing: html.includes("상품 준비중"),
};
console.log(JSON.stringify(checks, null, 2));
process.exit(checks.status === 200 && checks.hasGoBuy ? 0 : 1);
