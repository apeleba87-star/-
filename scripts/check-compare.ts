import assert from "node:assert/strict";
import fs from "node:fs";
import { comparisonsForBlog } from "../lib/compare/seo";
import { COMPARE_IMAGES, makerImage, pickCoupangMatch } from "../lib/compare/images";
import { costForMl, costPerDilutedLiter, parseTotalVolumeMl, pickComparePrice } from "../lib/compare/cost";
import { COMPARISONS, COMPARE_BRIEF, COMPARE_PRODUCTS } from "../lib/compare/data";

// 비교 데이터와 비용 계산 점검
assert.equal(parseTotalVolumeMl("500ml×4"), 2000);
assert.equal(parseTotalVolumeMl("1.5L x 2개"), 3000);
assert.equal(parseTotalVolumeMl("500g"), null);
const row = { product_id: "a", pack_label: "1L×2", volume_ml: null, price_krw: 5000, seller: "coupang", priced_at: "2027-01-01", comparable: true };
const now = new Date("2027-01-10");
const price = pickComparePrice([row], "a", now)!;
assert.equal(costForMl(price, 500), 1250);
assert.equal(costPerDilutedLiter(price, 9), 250);
assert.equal(pickComparePrice([row], "a", new Date("2027-03-01")), null);
assert.equal(pickComparePrice([{ ...row, comparable: false }], "a", now), null);

assert.equal(new Set(COMPARISONS.map((c) => c.slug)).size, COMPARISONS.length);
for (const c of COMPARISONS) {
  assert.ok(`compare_${c.slug}`.length <= 64);
  for (const id of c.ids) {
    const p = COMPARE_PRODUCTS[id];
    assert.ok(p, id);
    for (const r of c.rows) assert.ok(r.key in p.facts, `${id}.${r.key}`);
    for (const d of c.doses ?? []) assert.ok(p.doseMl?.[d.key], `${id}.${d.key}`);
  }
  for (const p of c.picks) assert.ok(c.ids.includes(p.id), p.id);
  for (const k of COMPARE_BRIEF[c.slug].keys) assert.ok(c.rows.some((r) => r.key === k), k);
  if (c.parent) assert.ok(COMPARISONS.some((x) => x.slug === c.parent));
}
for (const id of Object.keys(COMPARE_PRODUCTS)) {
  assert.ok(COMPARE_IMAGES[id], id);
  const img = makerImage(id);
  if (img) assert.ok(fs.existsSync(`public${img}`), img);
}
const cp = (productName: string) => ({ productName, productImage: "https://x" });
assert.equal(pickCoupangMatch("pungklin-drain-cleaner", [cp("펑크린 울트라겔")]), null);
assert.ok(pickCoupangMatch("3m-pic10", [cp("3M 스티커 클리너 PIC-10")]));
const forBlog = (title: string) => comparisonsForBlog(COMPARISONS, { slug: "x", title }).map((c) => c.slug);
assert.deepEqual(forBlog("드럼세탁기 곰팡이 제거"), ["washer-cleaner"]);
assert.deepEqual(forBlog("벽지 곰팡이 원인"), []);
console.log("compare ok");
