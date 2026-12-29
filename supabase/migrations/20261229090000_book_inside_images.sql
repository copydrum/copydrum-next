-- 교재·악보집 상세 화면에서 표지 뒤에 넘겨 보는 책속 그림(차례·본문 몇 쪽)의 공개 주소를 순서대로 저장한다.
-- 표지는 넣지 않는다(thumbnail_url 을 쓴다). 비어 있으면 예전처럼 미리보기 한 장(preview_image_url)만 보인다.
-- inside_images_en 은 한국어 외 사이트용이고, 비어 있으면 inside_images 를 보여 준다.
-- 되돌리기: ALTER TABLE public.drum_sheets DROP COLUMN inside_images, DROP COLUMN inside_images_en;
ALTER TABLE public.drum_sheets
  ADD COLUMN IF NOT EXISTS inside_images text[],
  ADD COLUMN IF NOT EXISTS inside_images_en text[];
COMMENT ON COLUMN public.drum_sheets.inside_images IS '교재·악보집 책속 그림 주소(순서대로). 없으면 null';
COMMENT ON COLUMN public.drum_sheets.inside_images_en IS '한국어 외 사이트에 보이는 영어판 책속 그림 주소. 없으면 null';
NOTIFY pgrst, 'reload schema';
