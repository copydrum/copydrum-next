-- 계정 관련 함수는 서버(service_role)만 부를 수 있게 한다.
-- 로그인하지 않은 사람도 이메일의 가입 여부를 조회하거나 계정 생성 함수를 부를 수 있었다.
REVOKE ALL ON FUNCTION public.get_user_id_by_email(text), public.create_user_with_profile(text, text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(text), public.create_user_with_profile(text, text, text, text, text, text)
  TO service_role;
