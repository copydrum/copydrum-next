-- 교재·악보집의 영어판. 한 번 사면 한국어판(pdf_url)과 영어판을 모두 받는다.
-- PDF 는 pdf_url 과 같이 비공개 버킷(sheet-pdfs) 안의 경로만, 표지·미리보기는 공개 주소를 저장한다.
-- 비어 있으면 한국어판 표지·미리보기를 그대로 보여 준다.
-- 되돌리기: ALTER TABLE public.drum_sheets DROP COLUMN pdf_url_en, DROP COLUMN thumbnail_url_en, DROP COLUMN preview_image_url_en;
ALTER TABLE public.drum_sheets
  ADD COLUMN IF NOT EXISTS pdf_url_en text,
  ADD COLUMN IF NOT EXISTS thumbnail_url_en text,
  ADD COLUMN IF NOT EXISTS preview_image_url_en text;
COMMENT ON COLUMN public.drum_sheets.pdf_url_en IS '영어판 PDF 경로 (sheet-pdfs 버킷). 없으면 null';
COMMENT ON COLUMN public.drum_sheets.thumbnail_url_en IS '한국어 외 사이트에 보이는 영어판 표지. 없으면 null';
COMMENT ON COLUMN public.drum_sheets.preview_image_url_en IS '한국어 외 사이트에 보이는 영어판 미리보기. 없으면 null';
NOTIFY pgrst, 'reload schema';
