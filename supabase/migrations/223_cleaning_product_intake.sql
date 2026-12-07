-- 제품 인입 대기함 (Content OS 등 외부 → 사이트).
-- cleaning_products 와 분리된 별도 테이블. 공개 화면·공개 읽기와 무관하다.
-- 외부 API(service role)가 pending 으로만 넣고, 관리자가 승인해야 cleaning_products 로 복사된다.
-- 기존 테이블은 변경하지 않는다.

create table if not exists cleaning_product_intake (
  -- 제안 제품 id (brand-product). cleaning_products.id 와 같은 규칙.
  id text primary key
    check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 80),
  -- 정규화된 제품 필드(snake_case). 공개 DB 컬럼과 같은 이름.
  payload jsonb not null,
  -- 근거 자료 [{ "title", "url", "type" }]
  sources jsonb not null default '[]'::jsonb,
  -- 마스터에 없는 재질·오염 제안 { "materials": [...], "contaminants": [...] } — 사이트에 반영하지 않음
  suggested_taxonomy jsonb not null default '{}'::jsonb,
  -- 성분·제조사·가격 등 현재 사이트 필드가 없는 정보 (보관만)
  extra jsonb not null default '{}'::jsonb,
  intake_status text not null default 'pending'
    check (intake_status in ('pending', 'approved', 'rejected')),
  -- 같은 id 로 대기 중 덮어쓴 횟수 (최초 전송 = 1)
  submit_count int not null default 1,
  -- 승인 시 사람이 고른 공개 상태
  approved_status text
    check (approved_status in ('draft', 'active')),
  review_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cleaning_product_intake_status
  on cleaning_product_intake (intake_status, created_at desc);

alter table cleaning_product_intake enable row level security;

-- 공개(anon) 접근은 정책도 권한도 주지 않는다.
revoke all on table cleaning_product_intake from anon;
revoke all on table cleaning_product_intake from authenticated;
grant select, update on table cleaning_product_intake to authenticated;
grant select, insert, update, delete on table cleaning_product_intake to service_role;

create policy "cleaning_product_intake_admin_select"
  on cleaning_product_intake for select
  to authenticated
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('admin', 'editor')
    )
  );

create policy "cleaning_product_intake_admin_update"
  on cleaning_product_intake for update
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

comment on table cleaning_product_intake is
  '외부(Content OS) 제품 인입 대기함. 관리자 승인 전에는 공개되지 않는다.';
