-- 주문제작 완성본 버킷(custom-orders)을 비공개로 바꾼다. 2026-12-23 운영 DB 에 실행함.
-- 고객은 /api/custom-orders/download 가 본인 주문·횟수·기간을 확인한 뒤 주는 서명 주소로만 받는다.
-- 아래 규칙이 남아 있으면 횟수·기간 확인 없이 직접 받을 수 있어 함께 막는다.
begin;
update storage.buckets set public = false where id = 'custom-orders';
alter policy "사용자는 자신의 주문제작 파일 다운로드 가능" on storage.objects using (false);
commit;

-- 되돌리기 (코드까지 되돌릴 때는 이 SQL 을 먼저 실행한다)
-- begin;
-- update storage.buckets set public = true where id = 'custom-orders';
-- alter policy "사용자는 자신의 주문제작 파일 다운로드 가능" on storage.objects
--   using (
--     bucket_id = 'custom-orders' and exists (
--       select 1 from custom_orders
--       where custom_orders.completed_pdf_url like '%' || objects.name || '%'
--         and custom_orders.user_id = auth.uid()
--     )
--   );
-- commit;
