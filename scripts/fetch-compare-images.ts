import fs from "fs";
import path from "path";
import sharp from "sharp";

// 제조사 공식 페이지의 대표 사진을 public/compare/<id>.webp로 저장한다.
// 값이 이미지 주소면 그대로 받고, 페이지 주소면 og:image를 쓴다.
const SOURCES: Record<string, string> = {
  "pungklin-drain-cleaner": "https://www.yuhan.co.kr/__DATA/YH_PRODUCTS/2026/12/ycc23.jpg",
  "pungklin-ultra-gel": "https://yuhanclorox.com/product/%ED%8E%91%ED%81%AC%EB%A6%B0-%EC%9A%B8%ED%8A%B8%EB%9D%BC%EA%B2%94-500ml/",
  "yuhanrox-mold-remover": "https://yuhanclorox.com/product/%EC%9C%A0%ED%95%9C%EB%9D%BD%EC%8A%A4-%EA%B3%B0%ED%8C%A1%EC%9D%B4-%EC%A0%9C%EA%B1%B0%EC%A0%9C-500ml/",
  "yuhanrox-multiaction-washer": "https://yuhanclorox.com/product/%EC%9C%A0%ED%95%9C%EB%9D%BD%EC%8A%A4-%EC%84%B8%ED%83%81%EC%A1%B0-%EC%84%B8%EC%A0%95%EC%A0%9C-500ml/",
  "homestar-magic-pungpung": "https://www.lgcaremall.com/product/detail/S10064396",
  "homestar-mold-ssak-gel": "https://www.lgcaremall.com/product/detail/S10011130",
  "homestar-mold-ssak-spray": "https://www.lgcaremall.com/product/detail/S10002218",
  "homestar-rox-3x-foam": "https://www.lgcaremall.com/product/detail/S10009190",
  "homestar-perfect-washer": "https://www.lgcaremall.com/product/detail/S10001251",
};

// 묶음 사진에서 한 개만 잘라 쓴다
const BUNDLE: Record<string, number> = { "homestar-mold-ssak-spray": 3 };

const headers = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36" };

async function get(url: string) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

async function main() {
  const dir = path.join(process.cwd(), "public", "compare");
  fs.mkdirSync(dir, { recursive: true });
  const only = process.argv.slice(2);
  for (const [id, src] of Object.entries(SOURCES)) {
    if (only.length && !only.includes(id)) continue;
    try {
      let res = await get(src);
      if (res.headers.get("content-type")?.includes("html")) {
        const html = await res.text();
        const og = html.match(/<meta[^>]+og:image["'][^>]+content=["']([^"']+)/)?.[1];
        if (!og) throw new Error("no og:image");
        res = await get(new URL(og, src).href);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const flat = await sharp(buf).flatten({ background: "#fff" }).toBuffer();
      let trimmed = await sharp(flat).trim({ threshold: 12 }).toBuffer().catch(() => flat);
      if (BUNDLE[id]) {
        const m = await sharp(trimmed).metadata();
        const one = await sharp(trimmed).extract({ left: 0, top: 0, width: Math.floor(m.width! / BUNDLE[id]), height: m.height! }).toBuffer();
        trimmed = await sharp(one).trim({ threshold: 12 }).toBuffer();
      }
      await sharp(trimmed)
        .resize(440, 440, { fit: "contain", background: "#fff" })
        .extend({ top: 20, bottom: 20, left: 20, right: 20, background: "#fff" })
        .webp({ quality: 82 })
        .toFile(path.join(dir, `${id}.webp`));
      console.log("ok", id, res.url);
    } catch (e) {
      console.log("fail", id, (e as Error).message);
    }
  }
}
main();
