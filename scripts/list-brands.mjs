import fs from "fs";

const f = "lib/knowledge-hub/cleaning-knowledge/source/products.parsed.json";
const arr = JSON.parse(fs.readFileSync(f, "utf8"));
const brands = new Map();
for (const p of arr) {
  const b = (p.brand || "").trim();
  if (!b) continue;
  brands.set(b, (brands.get(b) || 0) + 1);
}
console.log(
  [...brands.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"))
    .map(([n, c]) => `${c}\t${n}`)
    .join("\n"),
);
console.log("--- sample names ---");
for (const p of arr.slice(0, 15)) {
  console.log(p.brand, "|", p.name);
}
