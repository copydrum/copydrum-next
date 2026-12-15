-- 악보 slug 가 바뀌어도 옛 주소가 새 주소로 영구 이동(308)되도록 옛 slug 를 기록한다.
--
-- 규칙
-- - 옛 slug → 곡(id) 로 적는다. 이동할 때는 그 곡의 "지금" slug 로 보낸다. 그래서 A→B→C 처럼
--   이름이 여러 번 바뀌어도 이동은 한 번이고, 이동이 이동을 부르는 고리가 생기지 않는다.
-- - 실제 곡이 먼저다: 사이트는 slug 로 곡을 먼저 찾고, 없을 때만 이 표를 본다.
--   어떤 곡이 옛 slug 를 다시 현재 slug 로 쓰게 되면 그 줄은 트리거가 지운다.
-- - slug 가 실제로 바뀔 때만 적는다. 곡을 지우면 그 곡의 줄도 같이 지워져 404 로 남는다.
--
-- 되돌리기:
--   drop trigger if exists trg_drum_sheets_record_old_slug on public.drum_sheets;
--   drop function if exists public.drum_sheets_record_old_slug();
--   drop table if exists public.drum_sheet_slug_redirects;

create table if not exists public.drum_sheet_slug_redirects (
  old_slug   text primary key,
  sheet_id   uuid not null references public.drum_sheets(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_drum_sheet_slug_redirects_sheet on public.drum_sheet_slug_redirects(sheet_id);

alter table public.drum_sheet_slug_redirects enable row level security;

drop policy if exists "slug redirects are public" on public.drum_sheet_slug_redirects;
create policy "slug redirects are public" on public.drum_sheet_slug_redirects
  for select using (true);

create or replace function public.drum_sheets_record_old_slug()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and old.slug is not null and old.slug <> ''
     and new.slug is distinct from old.slug then
    insert into public.drum_sheet_slug_redirects (old_slug, sheet_id)
    values (old.slug, new.id)
    on conflict (old_slug) do update set sheet_id = excluded.sheet_id, created_at = now();
  end if;

  -- 이 곡이 지금 쓰는 slug 는 더 이상 옛 주소가 아니다
  if new.slug is not null then
    delete from public.drum_sheet_slug_redirects where old_slug = new.slug;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_drum_sheets_record_old_slug on public.drum_sheets;
create trigger trg_drum_sheets_record_old_slug
  after insert or update of slug on public.drum_sheets
  for each row execute function public.drum_sheets_record_old_slug();

-- 처음 4줄 (서치 콘솔 404 예시에서 확인한 것)
insert into public.drum_sheet_slug_redirects (old_slug, sheet_id)
select v.old_slug, s.id
from (values
  ('holding-out-for-a-hero-앨범-bonnie-tyler', 'holding-out-for-a-hero-bonnie-tyler'),
  ('그때의-나-그때의-우리-어반자카파',          '어반자카파-그때의-나-그때의-우리'),
  ('for-all-youve-done-hillsong-29f7',          'for-all-youve-done-hillsong'),
  ('주-이름-찬양-나비워십',                     '주-이름-찬양-나비워십-ba61')
) as v(old_slug, new_slug)
join public.drum_sheets s on s.slug = v.new_slug
where not exists (select 1 from public.drum_sheets x where x.slug = v.old_slug)
on conflict (old_slug) do nothing;
