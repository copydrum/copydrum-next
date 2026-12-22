-- 검색창 추천: 똑같이 맞는 곡끼리는 바로 받을 수 있는 곡이 먼저, 선주문 곡은 그 뒤 (2026-12-22)
-- 되돌리기: 20261216120000_search_fuzzy_and_suggestions.sql 의 search_sheet_suggestions 를 다시 실행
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
                      (ds.sales_type = 'PREORDER') asc nulls first,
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
