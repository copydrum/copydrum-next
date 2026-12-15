-- 판매 중지(is_active = false) 악보 중 지워도 되는 곡만 삭제한다. (2026-12-15, 대표님 지시)
--
-- 남기는 곡 (삭제하지 않음)
--   1) 지금 사이트에서 완료 주문이 있는 곡: order_items 가 CASCADE 라 지우면 구매 내역·매출이 사라진다
--   2) 옛 사이트 구매 기록(legacy_order_sheets)이 있는 곡: 이것도 CASCADE, 손님 구매 내역·다시 받기에 쓰인다
--   3) 블로그 홍보 기록(marketing_posts)이 있는 곡: sheet_id 가 NOT NULL·NO ACTION 이라 삭제가 막히고,
--      네이버·티스토리 글의 링크가 살아 있게 둔다
-- storage 의 PDF·미리보기 파일은 지우지 않는다.
--
-- 백업
--   - 816곡 전체 행: C:\Users\User\Documents\01_Work\카피드럼 작업\백업\2026-12-15_판매중지악보_삭제전\drum_sheets_inactive_816.json
--   - DB 안 복사본: public.backup_20261215_deleted_drum_sheets (삭제한 곡 행 전체)
--                    public.backup_20261215_deleted_drum_sheet_categories (같이 지워지는 분류 행, 조사 때 0행)
--
-- 되돌리기 (지운 곡 다시 넣기):
--   insert into public.drum_sheets select * from public.backup_20261215_deleted_drum_sheets;
--   insert into public.drum_sheet_categories select * from public.backup_20261215_deleted_drum_sheet_categories;

begin;

create table public.backup_20261215_deleted_drum_sheets as
select d.*
from public.drum_sheets d
where d.is_active = false
  and not exists (select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
                  where oi.drum_sheet_id = d.id and o.status = 'completed')
  and not exists (select 1 from public.order_items oi where oi.drum_sheet_id = d.id)
  and not exists (select 1 from public.legacy_order_sheets l where l.drum_sheet_id = d.id)
  and not exists (select 1 from public.marketing_posts m where m.sheet_id = d.id);

create table public.backup_20261215_deleted_drum_sheet_categories as
select c.* from public.drum_sheet_categories c
where c.sheet_id in (select id from public.backup_20261215_deleted_drum_sheets);

-- 백업 표는 관리자만 (공개 API 로 읽히지 않게)
alter table public.backup_20261215_deleted_drum_sheets enable row level security;
alter table public.backup_20261215_deleted_drum_sheet_categories enable row level security;

delete from public.drum_sheets d
where d.id in (select id from public.backup_20261215_deleted_drum_sheets);

-- 확인: 판매 중 곡 수가 그대로이고, 판매 중지 곡은 남긴 곡만 남았는지
select
  (select count(*) from public.backup_20261215_deleted_drum_sheets) as deleted,
  (select count(*) from public.drum_sheets where is_active = true) as active_now,
  (select count(*) from public.drum_sheets where is_active = false) as inactive_kept;

commit;
