-- 제품 용량별 판매가 스냅샷. 현재가와 이전가를 함께 남긴다.
-- 공개 화면은 이 테이블을 읽지 않는다. 비용 비교 UI는 이후 단계에서만 연결한다.
-- 사용량·희석은 제품 마스터에 두고, 가격은 용량·조사일·출처와 분리한다.

create table if not exists cleaning_product_price_snapshots (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  pack_label text not null,
  volume_ml integer check (volume_ml is null or volume_ml > 0),
  price_krw integer not null check (price_krw > 0),
  listing_id text,
  sales_url text,
  seller text not null default 'smartstore',
  priced_at date not null,
  source text not null,
  note text,
  comparable boolean not null default true,
  is_current boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  superseded_at timestamptz,
  constraint cleaning_product_price_snapshots_pack_check check (char_length(pack_label) between 1 and 80),
  constraint cleaning_product_price_snapshots_url_check check (sales_url is null or sales_url ~* '^https?://'),
  constraint cleaning_product_price_snapshots_source_check check (char_length(source) between 1 and 80),
  constraint cleaning_product_price_snapshots_seller_check check (char_length(seller) between 1 and 80)
);

create index if not exists idx_cleaning_product_price_snapshots_product
  on cleaning_product_price_snapshots (product_id, is_current, priced_at desc);

create unique index if not exists idx_cleaning_product_price_snapshots_current_listing
  on cleaning_product_price_snapshots (listing_id)
  where is_current and listing_id is not null;

alter table cleaning_product_price_snapshots enable row level security;

revoke all on table cleaning_product_price_snapshots from anon;
revoke all on table cleaning_product_price_snapshots from authenticated;
grant select, insert, update on table cleaning_product_price_snapshots to authenticated;

drop policy if exists "cleaning_product_price_snapshots_admin_read" on cleaning_product_price_snapshots;
drop policy if exists "cleaning_product_price_snapshots_admin_insert" on cleaning_product_price_snapshots;
drop policy if exists "cleaning_product_price_snapshots_admin_update" on cleaning_product_price_snapshots;

create policy "cleaning_product_price_snapshots_admin_read"
  on cleaning_product_price_snapshots for select
  to authenticated
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('admin', 'editor')
    )
  );

create policy "cleaning_product_price_snapshots_admin_insert"
  on cleaning_product_price_snapshots for insert
  to authenticated
  with check (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('admin', 'editor')
    )
  );

create policy "cleaning_product_price_snapshots_admin_update"
  on cleaning_product_price_snapshots for update
  to authenticated
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('admin', 'editor')
    )
  )
  with check (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('admin', 'editor')
    )
  );

-- 2026-10-15 스마트스토어 조사에 적힌 용량별 판매가 스냅샷.
-- 가격·용량은 조사 문서와 스토어 추출본이 일치하는 등록 제품만 넣는다.
-- sales_url은 실제 상품 URL이 확인되기 전까지 비운다. 쿠팡 구매 버튼 가격으로 쓰지 않는다.

insert into cleaning_product_price_snapshots (
  product_id, pack_label, volume_ml, price_krw, listing_id, sales_url, seller, priced_at, source, note, comparable, is_current
)
select v.product_id, v.pack_label, v.volume_ml, v.price_krw, v.listing_id, v.sales_url, v.seller, v.priced_at, v.source, v.note, v.comparable, v.is_current
from (
  values
  ('aerochem-kemi-2', '18.75L', 18750, 29000, '7588807233', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochem-kemi-3', '18.75L', 18750, 41000, '7589702340', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochem-sha-clean', '18.75L', 18750, 28600, '7452627521', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochemi-k-1', '18.75L', 18750, 31000, '7589725527', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochemi-k-123', '18.75L', 18750, 36000, '7589746159', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochemi-super-hicoat', '18.75L', 18750, 60000, '7514067021', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('aerochemi-win-glass', '18.75L', 18750, 31500, '10764901321', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('comerce-sb-clean', '400g', null, 5200, '9407490417', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, false, true),
  ('diversey-accumix', '946ml', 946, 15500, '10231372794', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('diversey-big-bare', '18.75L', 18750, 79000, '6933731157', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('diversey-soft-care-pearl', '5L', 5000, 23100, '10154638355', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('diversey-vectra', '18.75L', 18750, 109000, '6721239491', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecoc-hwacheong', '18.75L', 18750, 39000, '10865487575', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-carestrip', '20L', 20000, 121000, '7155889070', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-encompass', '3.75L', 3750, 47500, '7124563898', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-greasecutter', '18.75L', 18750, 84000, '6622698295', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-helios-brillant', '500ml', 500, 33000, '11946511409', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-helios-brillant', '500ml×6', null, 165000, '11946850711', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, false, true),
  ('ecolab-high-performance-neutral-floor-cleaner', '용량 미기재', null, 98100, '6771571310', null, 'smartstore', date '2026-10-15', 'smartstore_import', '스토어 리스팅에 용량이 없어 단가 비교에 쓰지 않음', false, true),
  ('ecolab-into-fresh', '1L', 1000, 8800, '6830503827', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-lavender-magic', '500ml', 500, 17900, '10269474617', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-medallion', '946ml', 946, 18900, '11946883363', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-novasan', '20L', 20000, 172000, '7342986737', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-oasis-137', '용량 미기재', null, 99000, '6721222833', null, 'smartstore', date '2026-10-15', 'smartstore_import', '스토어 리스팅에 용량이 없어 단가 비교에 쓰지 않음', false, true),
  ('ecolab-oven-cleaner-magic', '20L', 20000, 136000, '8703844119', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ecolab-sanitizing-wash-n-walk', '9.5kg', null, 294800, '9285511599', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, false, true),
  ('greensangsa-blackhole-glass-coating-q', '1.8L', 1800, 36000, '13063580316', null, 'smartstore', date '2026-10-15', 'smartstore_import', '리스팅에 사은품이 포함되어 단가 비교에서 제외', false, true),
  ('greensangsa-blackhole-glass-coating-q', '500ml', 500, 19900, '13063514490', null, 'smartstore', date '2026-10-15', 'smartstore_import', '리스팅에 사은품이 포함되어 단가 비교에서 제외', false, true),
  ('gyeyang-mold-zero-gold', '20L', 20000, 65000, '10493783364', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('gyeyang-mold-zero-gold', '500ml', 500, 4000, '13751404322', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('hygiene-neopro-rc', '18.75L', 18750, 58000, '10231419764', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('hygiene-neopro-rc', '1L', 1000, 5300, '10231403950', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kangaroo-easy-clean', '18.75L', 18750, 30000, '7556616474', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kangaroo-easy-strip', '18.75L', 18750, 32000, '7556578225', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kidchem-midas', '200ml', 200, 8000, '10603890273', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kidchem-midas', '410ml', 410, 14500, '10603912263', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-all-clean-pro-s', '18.75L', 18750, 45000, '11590643300', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-go-star', '18.75L', 18750, 31000, '10640108073', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-go-star', '1L', 1000, 3500, '10640096637', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-go-star-prime', '18.75L', 18750, 51500, '10325860992', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-go-star-prime', '1L', 1000, 4900, '10325848688', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-longtime', '18.75L', 18750, 43900, '8257672160', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-oven-cleaner', '18.75L', 18750, 35500, '10298345191', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-oven-cleaner', '3.75L', 3750, 8500, '10298338058', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-radiant', '18.75L', 18750, 60000, '8257684247', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-speed-remover-n', '3.75L', 3750, 31000, '12079941075', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-speed-remover-n', '550ml', 550, 6200, '10212762072', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-super-clean-up-power', '18.75L', 18750, 49500, '10298360147', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-super-clean-up-power', '3.75L', 3750, 11000, '10298355881', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-touch-clean', '18.75L', 18750, 27000, '10376550817', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-touch-clean-gold-a', '18.75L', 18750, 43500, '10376845200', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-touch-clean-gold-a', '1L', 1000, 4900, '10376837051', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('kns-touch-clean-gold-a', '3.75L', 3750, 9300, '10376840987', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('landmark-gp-1-orange', '18.75L', 18750, 43000, '8273700722', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('landmark-virtue', '18.75L', 18750, 26000, '10365981320', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-coating-88', '18.75L', 18750, 80000, '10212118846', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-foam-soap', '3.75L', 3750, 9600, '10529041327', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-forex-big', '18.75L', 18750, 61000, '9788574851', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-forex-fc', '18.75L', 18750, 38000, '8602104387', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-forex-free', '18.75L', 18750, 49000, '8601993592', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-forex-neutral', '18.75L', 18750, 40000, '8606321001', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-forex-neutral', '1L', 1000, 5000, '12410274405', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-higi-oven-cleaner', '18.75L', 18750, 42000, '8440810639', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-mp-queen', '18.75L', 18750, 72600, '10212136088', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-multipurpose-cleaner', '1.88L', 1880, 15000, '11630922267', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('malpyo-multipurpose-cleaner', '1.88L', 1880, 15000, '13105492124', null, 'smartstore', date '2026-10-15', 'smartstore_import', '리스팅에 사은품이 포함되어 단가 비교에서 제외', false, true),
  ('malpyo-new-zone-wax', '18.75L', 18750, 58000, '9788483760', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-s-clean', '1L', 1000, 5800, '8918251489', null, 'smartstore', date '2026-10-15', 'smartstore_import', '리스팅에 사은품이 포함되어 단가 비교에서 제외', false, true),
  ('taeyoung-s-clean', '3.8L', 3800, 21000, '12219645585', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-srs-q-plus', '500ml', 500, 8200, '10668948073', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-tacip-100e', '18.75L', 18750, 52400, '12219621584', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-tacip-100e', '4L', 4000, 14900, '10508147455', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-tas-150', '10L', 10000, 49000, '8945455878', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-tas-150', '3.8L', 3800, 22500, '8945443460', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-ts-105a', '1L', 1000, 4350, '8945392750', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('taeyoung-wrc-100', '4L', 4000, 13400, '10669084522', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-aroma-intense-ivedor', '1L', 1000, 19800, '8107323910', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-aroma-intense-ivetan', '1L', 1000, 19800, '8107327789', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-nowa-clean', '15L', 15000, 220000, '8117438559', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-sanet-br75', '1L', 1000, 24200, '8102553390', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-sanet-br75', '5L', 5000, 99000, '8102563252', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-sanet-perfect', '1L', 1000, 16500, '8117451419', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-tanex-cement-ex', '10L', 10000, 154000, '8107318950', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('tana-timber-lamitan', '1L', 1000, 16500, '8091948918', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('toiler-new-prime-accent', '18.75L', 18750, 38000, '9988385761', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('toiler-new-prime-accent', '1L', 1000, 5000, '9988358825', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('toiler-new-prime-accent', '4L', 4000, 14500, '9988375137', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('toiler-new-prime-accent', '750ml', 750, 5800, '9988364428', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ultrachem-can-do', '18.75L', 18750, 33000, '10528018273', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ultrachem-ultra-de-odor', '3.75L', 3750, 48500, '10231488084', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('ultrachem-ultra-stain', '3.75L', 3750, 30000, '10560818751', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('zep-quick-easy-q1-glass', '2L', 2000, 29000, '10443070902', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('zep-quick-easy-q2-bathroom', '2L', 2000, 32900, '10443086051', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('zep-quick-easy-q41-floor', '2L', 2000, 34300, '10443112956', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('zep-quick-easy-q5-dish', '2L', 2000, 32900, '10443124893', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true),
  ('zep-quick-easy-q91-super-klean', '2L', 2000, 34700, '10443133830', null, 'smartstore', date '2026-10-15', 'smartstore_import', null, true, true)
) as v(product_id, pack_label, volume_ml, price_krw, listing_id, sales_url, seller, priced_at, source, note, comparable, is_current)
where exists (select 1 from cleaning_products p where p.id = v.product_id)
  and not exists (
    select 1 from cleaning_product_price_snapshots s
    where s.listing_id = v.listing_id and s.is_current
  );
