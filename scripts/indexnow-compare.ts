import { COMPARISONS } from "../lib/compare/data";

// 비교 페이지를 IndexNow(네이버·빙)에 알린다. 배포가 끝난 뒤 실행한다.
const host = "www.cleanidex.co.kr";
const key = "7c3e9a41d5b84f26a0e1c8b7d2f49563";
const base = `https://${host}`;
const urlList = [`${base}/compare`, ...COMPARISONS.map((c) => `${base}/compare/${c.slug}`)];

async function main() {
  for (const url of [...urlList, `${base}/${key}.txt`]) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
  }
  for (const endpoint of ["https://searchadvisor.naver.com/indexnow", "https://api.indexnow.org/indexnow"]) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${base}/${key}.txt`, urlList }),
    });
    console.log(endpoint, res.status, (await res.text()).slice(0, 200));
  }
}
main();
