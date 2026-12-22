-- drum-sheets(공개 그림 버킷) 업로드를 관리자만 할 수 있게 한다.
-- 예전에는 로그인한 회원이면 누구나 파일을 올릴 수 있었다. 사이트에서 이 버킷에 올리는 기능은 관리자용뿐이다.
-- 서버와 업로드 도구가 쓰는 service_role 키는 이 규칙의 영향을 받지 않는다.
-- (storage.objects 는 소유자가 아니라 규칙 이름은 바꿀 수 없다)
--
-- 되돌리기:
--   alter policy "Allow authenticated upload 1w1ed7_0" on storage.objects with check (bucket_id = 'drum-sheets');
--   alter policy "Authenticated users can upload files" on storage.objects
--     with check (bucket_id = 'drum-sheets' and auth.role() = 'authenticated');

begin;

alter policy "Allow authenticated upload 1w1ed7_0" on storage.objects
  with check (bucket_id = 'drum-sheets' and (select not public.request_is_untrusted()));

alter policy "Authenticated users can upload files" on storage.objects
  with check (
    bucket_id = 'drum-sheets'
    and auth.role() = 'authenticated'
    and (select not public.request_is_untrusted())
  );

commit;
