-- =====================================================================
-- 검색 오타 허용 + 입력 중 추천 (2026-12-16)
-- ---------------------------------------------------------------------
-- 1) pg_trgm 확장
-- 2) hangul_jamo(): 한글 음절을 자모로 풀어 쓴다 ("지난날" → "ㅈㅣㄴㅏㄴㄴㅏㄹ").
--    한 글자 오타("지난낧")도 비슷한 글자로 잡히게 하려는 것. 영어·숫자는 그대로.
-- 3) drum_sheets 에 표현식 색인 하나 (새 칸은 만들지 않는다)
-- 4) search_sheets_fuzzy(q): 일반 검색이 0곡일 때만 부르는 '비슷한 곡' 검색
-- 5) search_sheet_suggestions(q): 검색창에 입력하는 동안 보여 줄 곡 추천 (최대 8곡)
-- 6) search_logs 에 exact_count(정확히 맞은 곡 수), is_fuzzy(비슷한 곡으로 보여 줬는지) 칸 추가
-- 7) refresh_drum_sheet_view_counts() 다시 작성: 2026-05 부터 매일 2분 시간 초과로 실패(221회)
--    - 원인 1: 방문 기록 줄마다 "slug = 주소 OR id = 주소" 로 악보 전체와 비교 (43만 × 1.6만)
--    - 원인 2: 주소의 한글 slug 가 %EB%A8... 로 인코딩돼 있어 그대로는 맞지 않음
--    - 고침: 주소별로 먼저 묶고(수만 개) → 인코딩을 풀고 → slug / id 로 따로 맞춘다. 약 7초.
--
-- 두 함수 모두 security invoker: 기존 drum_sheets 읽기 권한(RLS) 그대로 따른다.
--
-- 되돌리기:
--   drop function if exists public.search_sheet_suggestions(text, integer);
--   drop function if exists public.search_sheets_fuzzy(text, integer);
--   drop index if exists public.idx_drum_sheets_search_trgm;
--   drop function if exists public.drum_sheet_search_text(text, text);
--   drop function if exists public.hangul_jamo(text);
--   alter table public.search_logs drop column if exists exact_count, drop column if exists is_fuzzy;
--   drop function if exists public.url_decode_safe(text);  (조회수 함수는 예전 것으로 되돌려도 다시 실패만 함)
--   (pg_trgm 확장은 남겨도 무해)
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

create or replace function public.hangul_jamo(input text)
returns text
language plpgsql
immutable
strict
parallel safe
as $$
declare
  cho  constant text := 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  jung constant text := 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  jong constant text := 'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  result text := '';
  ch text;
  code integer;
  t integer;
begin
  for i in 1..char_length(input) loop
    ch := substr(input, i, 1);
    code := ascii(ch);
    if code between 44032 and 55203 then
      code := code - 44032;
      result := result || substr(cho, code / 588 + 1, 1) || substr(jung, (code % 588) / 28 + 1, 1);
      t := code % 28;
      if t > 0 then
        result := result || substr(jong, t, 1);
      end if;
    else
      result := result || ch;
    end if;
  end loop;
  return result;
end;
$$;

-- 검색용 글자: 곡명 + 가수 + 띄어쓰기 뺀 곡명("좋은 날" ↔ "좋은날"), 소문자, 한글은 자모로
create or replace function public.drum_sheet_search_text(title text, artist text)
returns text
language sql
immutable
parallel safe
as $$
  select public.hangul_jamo(lower(
    coalesce(title, '') || ' ' || coalesce(artist, '') || ' ' || replace(coalesce(title, ''), ' ', '')
  ));
$$;

create index if not exists idx_drum_sheets_search_trgm
  on public.drum_sheets
  using gin (public.drum_sheet_search_text(title, artist) extensions.gin_trgm_ops)
  where is_active = true;

-- 비슷한 곡 검색: 일반 검색이 0곡일 때만 화면에서 부른다
create or replace function public.search_sheets_fuzzy(q text, max_results integer default 30)
returns table (id uuid, score real)
language sql
stable
security invoker
set search_path = public, extensions
set pg_trgm.word_similarity_threshold = 0.5
as $$
  with qq as (
    select public.hangul_jamo(lower(btrim(q))) as qj
  )
  select ds.id, word_similarity(qq.qj, public.drum_sheet_search_text(ds.title, ds.artist)) as score
  from public.drum_sheets ds, qq
  where ds.is_active = true
    and char_length(replace(btrim(q), ' ', '')) >= 3
    and qq.qj <% public.drum_sheet_search_text(ds.title, ds.artist)
  order by score desc, ds.sales_count desc
  limit least(greatest(coalesce(max_results, 30), 1), 50);
$$;

-- 입력 중 추천: 곡명·가수에 그대로 들어 있는 곡 먼저(곡명이 그 말로 시작하면 더 위, 많이 팔린 순),
-- 모자라면 비슷한 곡으로 채운다
create or replace function public.search_sheet_suggestions(q text, max_results integer default 8)
returns table (id uuid, title text, artist text, slug text, thumbnail_url text, youtube_url text, fuzzy boolean)
language sql
stable
security invoker
set search_path = public, extensions
set pg_trgm.word_similarity_threshold = 0.5
as $$
  with qq as (
    select
      lower(btrim(q)) as ql,
      replace(replace(replace(lower(btrim(q)), '\', '\\'), '%', '\%'), '_', '\_') as qe,
      public.hangul_jamo(lower(btrim(q))) as qj,
      least(greatest(coalesce(max_results, 8), 1), 20) as lim
  ),
  direct as (
    select ds.id, ds.title, ds.artist, ds.slug, ds.thumbnail_url, ds.youtube_url, false as fuzzy,
           row_number() over (
             order by (lower(ds.title) like qq.qe || '%') desc,
                      (lower(ds.artist) like qq.qe || '%') desc,
                      ds.sales_count desc,
                      ds.created_at desc
           ) as rn
    from public.drum_sheets ds, qq
    where ds.is_active = true
      and char_length(qq.ql) >= 1
      and (ds.title ilike '%' || qq.qe || '%' or ds.artist ilike '%' || qq.qe || '%')
  ),
  direct_top as (
    select d.* from direct d, qq where d.rn <= qq.lim
  ),
  fuzzy as (
    select ds.id, ds.title, ds.artist, ds.slug, ds.thumbnail_url, ds.youtube_url, true as fuzzy,
           row_number() over (
             order by word_similarity(qq.qj, public.drum_sheet_search_text(ds.title, ds.artist)) desc,
                      ds.sales_count desc
           ) as rn
    from public.drum_sheets ds, qq
    where ds.is_active = true
      and char_length(replace(qq.ql, ' ', '')) >= 3
      and (select count(*) from direct_top) < qq.lim
      and qq.qj <% public.drum_sheet_search_text(ds.title, ds.artist)
      and ds.id not in (select id from direct_top)
  )
  select id, title, artist, slug, thumbnail_url, youtube_url, fuzzy
  from (
    select *, 0 as tier from direct_top
    union all
    select *, 1 as tier from fuzzy
  ) u, qq
  order by tier, rn
  limit (select lim from qq);
$$;

grant execute on function public.search_sheets_fuzzy(text, integer) to anon, authenticated;
grant execute on function public.search_sheet_suggestions(text, integer) to anon, authenticated;

-- 6) 검색 기록 칸 추가
alter table public.search_logs
  add column if not exists exact_count integer,
  add column if not exists is_fuzzy boolean not null default false;

-- 7) 조회수 집계
create or replace function public.url_decode_safe(input text)
returns text
language plpgsql
immutable
strict
as $$
begin
  if position('%' in input) = 0 then
    return input;
  end if;
  return (
    select convert_from(
      string_agg(
        case when m[1] is not null then decode(m[1], 'hex') else convert_to(m[2], 'UTF8') end,
        ''::bytea order by o
      ),
      'UTF8'
    )
    from regexp_matches(input, '%([0-9a-fA-F]{2})|([^%]+|%)', 'g') with ordinality as t(m, o)
  );
exception when others then
  return input;
end;
$$;

create or replace function public.refresh_drum_sheet_view_counts()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  with raw as (
    select substring(page_url from '/(?:drum-sheet|sheet-detail)/([^/?#]+)') as k,
           count(*)::bigint as total,
           count(*) filter (where created_at >= now() - interval '7 days')::bigint as r7
    from page_views
    where page_url like '%/drum-sheet/%' or page_url like '%/sheet-detail/%'
    group by 1
  ),
  dec as (
    select public.url_decode_safe(k) as key, sum(total) as total, sum(r7) as r7
    from raw
    where k is not null
    group by 1
  ),
  matched as (
    select ds.id as sheet_id, d.total, d.r7 from dec d join drum_sheets ds on ds.slug = d.key
    union all
    select ds.id as sheet_id, d.total, d.r7 from dec d join drum_sheets ds on ds.id::text = d.key
  ),
  agg as (
    select sheet_id, sum(total)::bigint as total, sum(r7)::bigint as recent_7d
    from matched
    group by sheet_id
  )
  update drum_sheets ds
  set view_count_total = coalesce(agg.total, 0),
      view_count_7d = coalesce(agg.recent_7d, 0),
      view_count_updated_at = now()
  from (select id from drum_sheets) all_sheets
  left join agg on agg.sheet_id = all_sheets.id
  where ds.id = all_sheets.id
    and (ds.view_count_total is distinct from coalesce(agg.total, 0)
      or ds.view_count_7d is distinct from coalesce(agg.recent_7d, 0)
      or ds.view_count_updated_at is null);

  get diagnostics affected = row_count;
  raise notice 'refresh_drum_sheet_view_counts: % rows updated', affected;
end;
$$;

revoke all on function public.refresh_drum_sheet_view_counts() from public, anon, authenticated;
