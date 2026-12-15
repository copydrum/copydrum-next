-- =====================================================================
-- 사이트 검색 기록 + 악보별 판매 수 (2026-12-15)
-- ---------------------------------------------------------------------
-- 1) search_logs: 손님이 무엇을 검색했고 몇 곡이 나왔는지 기록 (곡 선정 자료)
--    - 이메일·IP·회원 ID는 저장하지 않는다.
--    - 쓰기는 서버 API(/api/search-log, service role)만. 브라우저 직접 접근 없음.
-- 2) drum_sheets.sales_count: 결제 완료된 판매 수. 검색·목록의 '인기순' 정렬에 쓴다.
--    하루 1회 cron 으로만 갱신 (평소 조회 비용 0).
--
-- 되돌리기:
--   select cron.unschedule('refresh-drum-sheet-sales-count');
--   drop function if exists refresh_drum_sheet_sales_count();
--   alter table drum_sheets drop column if exists sales_count, drop column if exists sales_count_updated_at;
--   drop table if exists search_logs;
-- =====================================================================

-- 1) 검색 기록
create table if not exists public.search_logs (
  id bigint generated always as identity primary key,
  query text not null,
  query_normalized text not null,
  result_count integer not null default 0,
  locale text,
  device text,              -- 'mobile' | 'desktop'
  is_member boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_search_logs_created_at on public.search_logs (created_at desc);
create index if not exists idx_search_logs_zero on public.search_logs (created_at desc) where result_count = 0;

alter table public.search_logs enable row level security;
-- 정책 없음: anon/authenticated 는 읽기·쓰기 불가. service role(서버 API, 관리자 SQL)만 접근.

-- 2) 판매 수
alter table public.drum_sheets
  add column if not exists sales_count integer not null default 0,
  add column if not exists sales_count_updated_at timestamptz;

create or replace function public.refresh_drum_sheet_sales_count()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  with agg as (
    select oi.drum_sheet_id as sheet_id, count(*)::int as cnt
    from order_items oi
    join orders o on o.id = oi.order_id
    where o.status in ('completed', 'payment_confirmed')
      and oi.drum_sheet_id is not null
    group by oi.drum_sheet_id
  )
  update drum_sheets ds
  set sales_count = coalesce(agg.cnt, 0),
      sales_count_updated_at = now()
  from (select id from drum_sheets) all_sheets
  left join agg on agg.sheet_id = all_sheets.id
  where ds.id = all_sheets.id
    and ds.sales_count is distinct from coalesce(agg.cnt, 0);

  get diagnostics affected = row_count;
  raise notice 'refresh_drum_sheet_sales_count: % rows updated', affected;
end;
$$;

revoke all on function public.refresh_drum_sheet_sales_count() from public, anon, authenticated;

-- 최초 1회 채우기
select public.refresh_drum_sheet_sales_count();

-- 매일 04:10 KST (= 19:10 UTC) 갱신
do $$
begin
  perform cron.unschedule('refresh-drum-sheet-sales-count');
exception when others then
  raise notice 'unschedule skipped: %', sqlerrm;
end;
$$;

select cron.schedule(
  'refresh-drum-sheet-sales-count',
  '10 19 * * *',
  $$ select public.refresh_drum_sheet_sales_count(); $$
);
