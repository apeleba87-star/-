# 클린아이덱스(Cleanidex) — GA 진단 + 사이트 구조 전체 브리프

**사이트:** https://www.cleanidex.co.kr  
**레포:** newslett (Next.js App Router)  
**작성 기준일:** 2026-12-08  
**목적:** 전환이 아니라 **리텐션 루프**  
`검색 유입 → 호기심 탐색(같은 세션 다음 페이지) → 다음날 재방문`

---

# Part A. GA4 진단 (60일)

## A1. 측정 정보

- GA4 property ID: `530239262`
- Measurement ID: `G-JXV9GMLMEZ`
- 기간: 최근 **60일** (28일도 비교함)
- Search Console: 미연동
- 로컬 캐시: `scripts/.cache/ga4-deep-60d.json`

## A2. 핵심 숫자 (60일)

| 지표 | 값 |
|------|-----|
| 신규 사용자 | 2,677 |
| 재방문 사용자 | 202 |
| **재방문 비중** | **≈7%** (28일도 ≈7% → 구조 문제) |
| Organic 세션 | 2,546 (≈81%) |
| Direct | 449 (반송 ≈70%) |
| AI (ChatGPT 등) | 59 |
| 모바일 | ≈69% |

### 소스

1. m.search.naver.com / referral — 1,949 (반송 35%)
2. naver / organic — 522
3. (direct) — 449 (반송 70%)
4. chatgpt.com — 59
5. bing — 42 / daum — 23 / **google organic — 6**

→ **네이버가 사실상 전부.**

## A3. 랜딩 세그먼트 (상위 100 랜딩, 경로 1단)

| 세그먼트 | 랜딩 세션 | 참여율 | pages/session | 판정 |
|---------|----------|--------|---------------|------|
| **products** | 918 | 68% | **2.31** | **엔진** |
| blog | 499 | 62% | **1.34** | 읽고 끝 |
| solutions | 464 | 62% | **1.52** | 참여되나 얕은 탐색/미로 |
| home | 350 | 42% | 2.75 | 반송 58%, 누수 |
| jobs | 130 | 35% | 2.40 | `/jobs/public` 반송 65% (현재는 미들웨어로 홈 리다이렉트 — 60일 히스토리) |
| services | 59 | 73% | 1.47 | 작음 |
| pollution | 25 | 64% | 2.08 | 랜딩 적음 |
| posts | 12 | — | — | 사이트맵 URL은 많지만 유입 거의 없음 |
| questions | 11 | — | — | 재방문 훅인데 유입 미미 |

### 페이지뷰 힌트

- products PV **1,657** (1위)
- pollution PV **245** vs 랜딩 **25** → **탐색 목적지로 쓰임** (입구는 아님)

### 28일 → 60일 비교

| 항목 | 28일 | 60일 | 해석 |
|------|------|------|------|
| 재방문 비중 | ≈7% | ≈7% | 기간 늘려도 안 오름 |
| 랜딩 1위 세그먼트 | blog 351 | products 918 | 제품이 본류로 확인 |
| 홈 반송 | 72% | 58% | 조금 나음. 여전히 약함 |
| blog pps | 1.43 | 1.34 | 탐색 안 됨 고착 |
| products pps | 2.42 | 2.31 | 엔진 유지 |
| 신규 구멍 | — | `/jobs/public` 130 | 채용·공공 유입 누수(히스토리) |

## A4. 상위 랜딩 (60일)

1. `/` — 350, 반송 58%
2. `/jobs/public` — 130, 반송 65%
3. `/blog/계단-청소약품-…` — 113
4. `/products/pb-1` — 107
5. `/solutions/home/windows/window/lime-deposit` — 93
6. `/blog/구연산-사용방법-총정리` — 88
7. `/products/kiehl-kallinex` — 85
8. `/products/kiehl-sanikal` — 82
9. `/products/kiehl-santex` — 77
10. `/products/kiehl-clarida-uni` — 58

승자 테마: **구체적 오염/약품** (계단·구연산·창틀 석회·요석·킬·PB-1)

## A5. 한 줄 결론

네이버로 들어오기는 잘 된다. **제품만 다음 페이지로 이어지고**, 블로그·solutions는 **읽고 끝나며**, 홈(·과거 jobs)에서 샌다. 재방문 **7% 고정**.

## A6. 우선순위

- **P1** blog·solutions → products/pollution 다리 (pps 1.3~1.5 → 목표 ≥1.8)
- **P2** 홈 이탈 + jobs 처리(이미 vault 리다이렉트됨 — 잔여 SEO/유입 정리)
- **P3** products 허브 강화 (이미 되는 패턴)
- **P4** questions/practice로 재방문 훅

목표 루프:  
`네이버 → blog/solutions → products/pollution → questions/practice → 다음날 복귀`

### 다음 측정 목표

1. blog/solutions pagesPerSession ≥ 1.8
2. 홈 반송 < 50%
3. 60일 재방문 비중 ≥ 12%
4. Search Console 쿼리×페이지로 승자 키워드 보강 (미연동)

---

# Part B. 현재 사이트 구조 (코드 기준)

## B1. 기술 스택

- **Next.js 16** App Router, React 19, TypeScript, Tailwind
- **Supabase** (Postgres + Auth + Storage) — 외부 CMS 없음, `/admin`이 자체 CMS
- 콘텐츠 저장 3방식:
  1. DB 중심 (`posts`, questions 등)
  2. **코드 시드 + DB 오버레이** (products, equipment, solutions, places)
  3. **정적 JSON/문서 빌드** (pollution 마스터, recipes, cases 등)
- 운영 canonical: `https://www.cleanidex.co.kr`
- 공통 셸: `app/layout.tsx` → `SiteShell` → Header/Footer
- 주요 메뉴: `lib/site/public-primary-nav.ts`
- DB 마이그레이션: `supabase/migrations/`
- 서버 연결: `lib/supabase-server.ts`

## B2. 공개 주요 메뉴 (헤더)

대략 순서:  
**홈 → AI 블로그 → 분류별(제품·재질·오염·장소) → 청소지식(/blog) → 청소업 실무(/practice) → 청소 질문 → 청소업체 전용관(견적·입찰·낙찰)**

메뉴에 **직접 안 뜨지만** 존재하는 허브: `/solutions`, `/services`, `/guides`, `/cleaning`, `/cases`, `/equipment`(홈 카드로는 연결), `/categories` 등 → sitemap·내부링크·검색으로 발견.

## B3. URL 택소노미 (지식 루프 핵심)

### 1) 홈 `/`

- 파일: `app/page.tsx` → `KnowledgeHubHome`
- 분기점. 가이드 검색 + 오염·재질·제품·장비·장소 카드 + 블로그·문의 링크
- 솔루션 “찾기”의 헤더 진입은 `/solutions`가 아니라 **`/pollution`** 쪽 UI

### 2) 제품 `/products`, `/products/[id]`

- 파일: `app/products/page.tsx`, `app/products/[id]/page.tsx`
- URL 키는 slug가 아니라 **제품 id**
- 원천: 문서 시드 JSON + `cleaning_products` DB 병합 + `knowledge_media` + 판매링크 (`lib/knowledge-hub/product-catalog.ts`)
- 상세(`ProductDetailView`): 사용법·희석·주의·전후사진·질문·**「이어서 탐색하기」**·구매(`/go/buy/[id]`)
- 밖으로: 같은 오염 제품, `/pollution/[id]`, 관련 `/blog`, 레시피, 질문
- **draft도 URL로 열림** but `noindex` + sitemap 제외 (“사례만” 노출 개념)
- **GA상 탐색 엔진** (pps ≈2.3)

### 3) 장비 `/equipment`, `/equipment/[id]`, `/equipment/[id]/models/[modelId]`

- 장비군 → 브랜드/기종
- 원천: `lib/knowledge-hub/equipment/*`, `cleaning_equipment`, `cleaning_equipment_models`
- `active`만 공개. 관련 장비·세정 제품 링크

### 4) 솔루션 `/solutions`, `/solutions/[place]/[space]/[part]/[slug]`

- **장소·공간·부위별 오염 해결** 페이지 (검색어 랜딩용)
- 허브: 키워드 + 장소→공간→부위 필터 (`SolutionsCatalog`)
- 상세: 요약·세제·절차·안전·원인·같은 부위 다른 오염·다음 솔루션·견적 CTA
- 세제 카드 → `/products/[id]`
- **「더 탐색」이 형제 solutions 위주** → GA에서 pps≈1.5와 일치 (구멍)
- 주의: **허브 카드 목록은 시드 중심**, 상세·sitemap은 DB published 오버레이 → 목록/상세 불일치 가능
- 레거시 `home/bathroom/...` → `home/restroom/...` 301
- 원천: `lib/knowledge-hub/solutions/seed.ts`, `cleaning_solution_pages`

### 5) 오염 `/pollution`, `/pollution/[id]`

- `/pollution` 허브 상단 = **솔루션 찾기 UI** (solutions와 공유 컴포넌트) + 접힌 오염 마스터 목록
- 상세: 오염 개요, 제품, 재질, 사례, 레시피, 가이드, **장소/부위별 solutions**, 견적
- **랜딩은 적고 PV는 많음** = 중간 허브 역할

### 6) 재질 `/materials`, `/materials/[id]`

- “이 표면에 뭘 써도 되나” 관점
- 호환 제품·자주 생기는 오염·장소별 솔루션·레시피
- 오염 카드: 레시피 있으면 `/cleaning`, 없으면 `/pollution`

### 7) 장소 작업 `/places`, `/places/[place]/[job]`

- **반복 작업 매뉴얼** (구인 job 아님). 중간 `/places/[place]` 페이지 없음
- 시드 + `cleaning_place_jobs` 병합
- 오염·솔루션·서비스로 연결. “오염 제거는 `/pollution`”으로 구분 안내

### 8) 서비스·가이드

- `/services`, `/services/[category]`, `/services/[category]/[topic]`
  - 15 카테고리: office-regular, move-in, renovation, window-one-time 등
- `/guides`, `/guides/[slug]` — 오염·재질 **주제 가이드** (엔티티 마스터와 다름)
- 공유 렌더러: `render-guide-page.tsx`
- 카탈로그: `lib/knowledge-hub/catalog.ts`
- `/search?q=` = **정적 CATALOG_TOPICS만** 검색 (제품·솔루션·블로그 통합검색 아님), `noindex`

### 9) 레시피·사례

- `/cleaning`, `/cleaning/[slug]` — 재질×오염×제품 **처방**
- `/cases`, `/cases/[id]` — 작업 **증거/결과** (실행 처방은 레시피, CTA는 제품 우선)

### 10) 글

- **청소지식** `/blog`, `/blog/[slug]`, `/blog/c/[slug]`  
  `posts.source_type='edu_blog'`
- **청소업 실무** `/practice`, `/practice/[slug]`, `/practice/c/[slug]`  
  `posts.source_type='practice_blog'`
- 공통 뷰: `components/edu-blog/EduBlogArticleView.tsx` — Markdown, `product_ids` 제품카드, `next_slug`/`related_slugs`
- **blog↔practice 자동 교차 next 없음**
- `/blog` 허브는 최신글 중심(카테고리 발견성 약함), `/practice`는 카테고리 칸 노출
- 발행 조건: `published_at` 존재·이내, `is_private=false`

### 11) 일반 글 `/posts/[id]`, `/categories`

- 일간 입찰 리포트 등 자동 글·일반 Markdown
- edu/practice 글이 `/posts`로 오면 전용 URL로 리다이렉트
- **GA상 `/posts` 랜딩은 거의 없음** (사이트맵 URL 많은 것과 무관)

### 12) 질문 `/questions`, `/questions/new`, `/questions/[id]/[slug]`

- 태그: 제품·오염·재질·장소
- 제품 상세 ↔ 질문 양방향
- 재방문 훅 후보이나 **유입·콘텐츠 얇음**

## B4. 내부 링크 / 탐색 패턴 (중요)

```
검색(네이버)
  ├─ /blog/[slug] ──(product_ids)──► /products/[id]     ※ 약함(GA pps 1.3)
  ├─ /solutions/... ──(세제카드)──► /products/[id]
  │                 └─(더 탐색)──► 형제 solutions만     ※ 구멍
  ├─ /products/[id] ──(이어서 탐색)──► 유사 제품
  │                ├─ /pollution/[id]
  │                ├─ /blog (역조회 최대 4)
  │                └─ 질문
  └─ /  ────────────────────────────────► 높은 이탈

/pollution ←── 제품/재질/솔루션에서 유입 (랜딩보다 PV↑)
/questions, /practice ← 재방문 훅인데 트래픽 적음
```

핵심 비대칭:

1. **제품만 “다음 탐색” UX가 강함** → GA 일치
2. **solutions 다음 이동이 동종 솔루션** → 루프 밖으로 안 나음
3. **blog는 제품 카드가 있어도 세션이 얕음** → 카드 노출/위치/유인 부족 가능
4. `/pollution`과 `/solutions`는 **다른 URL·같은 찾기 UI** (헤더 유입은 pollution, breadcrumb 귀환은 solutions)
5. “장소”가 3뜻: `/places`(작업루틴) / `/services`(서비스유형) / `/solutions`(부위 오염)

## B5. 업체·전환·도구 (지식 루프 외)

- 견적: `/inquiry/regular`, `/inquiry/move-in` → `POST /api/inquiry`
- `/estimate` 견적 진단기
- 입찰 `/tenders`(상세는 로그인), 낙찰 `/tender-awards`, 계약현황 `/contracts`
- `/ai-blog/*` — **로그인 사업자용 글 제작 툴** (공개 `/blog`와 별개, noindex)
- `/report/[token]` 현장 보고서 공유 (noindex)
- `/subscribe` 프리미엄 구독
- `/go/buy/[id]` 구매 아웃링크 집계
- `/about`, `/contact`, `/terms`, `/privacy`

## B6. 계정·운영

- Auth: `/login`, `/signup`, `/auth/callback`, `/onboarding`, `/mypage`
- Admin: `/admin/*` (role: admin/editor)
  - knowledge-hub(제품), equipment, solutions, places, materials, blog, practice, posts, questions, product-intake 등
- Ingest:
  - `POST /api/ingest/edu-blog/posts` (Bearer 시크릿, 즉시발행/초안/예약)
  - `POST /api/ingest/products` → `cleaning_product_intake` 검토 대기 → admin 승인
- Cron(`vercel.json`): 나라장터 수집, 자동 리포트, 예약글 캐시 재검증 등
  - `/api/cron/publish-scheduled-edu-blog`는 교육·실무 모두 처리

## B7. 보관함(현재 비공개) — 중요

`middleware.ts`가 아래를 **홈으로 302**:  
`/jobs`, `/jobs/*`, `/listings/*`, `/partners/*`, `/magam/*`, `/ugc/*`, `/marketing-report/*`, `/job-market-report/*`, `/advertise`, `/archive`, `/industry-news`, `/facilities`, `/p/*` 등

- 코드·admin UI는 **남아 있음** (삭제 ≠ 보관)
- **`/jobs/public`은 GA 60일에 랜딩 2위였으나, 현재는 직접 접근 시 홈으로 보냄**
- API도 `/api/jobs*`, `/api/magam/*` 등은 **410 Gone**

기타 리다이렉트:

- `/demand/*`, `/move/*` → `/services/move-in` (301)
- `/news` → `/services`
- `/services/pollution/*` → `/guides/*`

## B8. Sitemap·색인

- `app/sitemap.ts` → `/sitemap.xml` (revalidate 3600)
- 포함: 고정 허브 + products/equipment/solutions/places/pollution/materials/cleaning/cases + 공개 blog/practice/questions + 일부 posts/가이드
- 제외·약함: draft 제품, AI 블로그, 계정/admin, 검색, 보관 경로, 개별 tender 상세 등
- robots: admin/api/login/mypage/ai-blog 등 제한
- **sitemap 포함 ≠ 메뉴 노출 ≠ noindex 없음** (세 상태가 따로 움직임)
- 과거 실측(구조 진단 시점) sitemap 약 1,632 URL — solutions·posts URL 비중이 큼

## B9. IA 주의점 (다른 AI가 헷갈리기 쉬운 것)

1. pollution 허브 ≠ pollution 마스터 상세 ≠ guides 주제 ≠ cleaning 레시피 — **대체 URL 아님**
2. solutions 허브(시드) vs 상세(시드+DB) 원천 불일치 가능
3. `/search`는 카탈로그 가이드만 — 사이트 전체 검색 아님
4. 제품 DB 수정이 레시피/사례/오염 본문의 모든 추천을 바꾸진 않음(정적 경로 잔존)
5. 파일 트리에 jobs/listings가 있어도 **공개 기능으로 취급하면 안 됨** (vault)
6. 제품 draft / 블로그 draft / 장비 비활성은 서로 다른 공개 모델

---

# Part C. 다른 AI에게 시킬 작업 예시

1. P1: solutions/blog 템플릿에 “대표 제품 1~2 + pollution 허브” 블록 설계·구현안
2. 홈 IA를 모바일 기준 단순화 (반송 58%→50% 미만)
3. 내부링크 토폴로지: 승자 랜딩 10개 기준 최소 링크 그래프
4. questions/practice 재방문 훅 MVP
5. `/jobs/public` SEO 잔여(이미 리다이렉트) 정리 vs 지식 루프 편입 판단
6. Search Console 연동 후 쿼리×랜딩 매트릭스로 P1 대상 확정

---

# Part D. 관련 산출물

- GA 진단 캔버스: `.cursor/projects/.../canvases/cleanidex-ga-retention.canvas.tsx` (로컬 IDE)
- GA 60일 JSON: `scripts/.cache/ga4-deep-60d.json`
- GA OAuth 리포트 스크립트: `scripts/ga4-deep-report.mjs`, `scripts/ga4-oauth-report.mjs`
- 참고: GA UI에서 서비스 계정(`.iam.gserviceaccount.com`) Viewer 추가는 UI가 거절하는 경우가 있어, 개인 OAuth로 Data API를 읽었음
