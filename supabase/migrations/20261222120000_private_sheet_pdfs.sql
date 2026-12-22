-- 유료 악보 PDF 공개 유출 차단 (1단계 + 비공개 버킷 준비)
--
-- 1) drum-sheets 버킷의 파일 목록을 관리자만 볼 수 있게 한다.
--    공개 버킷의 그림 주소(/object/public/...)는 이 규칙과 무관하게 계속 열린다.
-- 2) PDF 전용 비공개 버킷 sheet-pdfs 를 만든다. 고객은 서명 주소로만 받는다.
--
-- 되돌리기:
--   alter policy "Anyone can view files" on storage.objects to public using (bucket_id = 'drum-sheets');
--   (sheet-pdfs 버킷은 파일이 있으면 지우지 말 것)

begin;

-- storage.objects 는 소유자가 아니라 규칙 이름은 바꿀 수 없다. 이름과 달리 이제 관리자 전용이다.
alter policy "Anyone can view files" on storage.objects
  to authenticated
  using (bucket_id = 'drum-sheets' and (select not public.request_is_untrusted()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sheet-pdfs', 'sheet-pdfs', false, 104857600, array['application/pdf'])
on conflict (id) do nothing;

create policy sheet_pdfs_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'sheet-pdfs' and (select not public.request_is_untrusted()));

create policy sheet_pdfs_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sheet-pdfs' and (select not public.request_is_untrusted()));

commit;
