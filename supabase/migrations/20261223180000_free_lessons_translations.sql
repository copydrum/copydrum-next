-- 무료 레슨 제목·요약·설명의 다른 언어 번역.
-- { "ja": { "title": "...", "summary": "...", "description": "..." }, "zh-CN": { ... } }
-- 한국어·영어는 기존 칸(title/title_en ...)을 그대로 쓰고, 번역이 없으면 영어로 보인다.
ALTER TABLE public.free_lessons ADD COLUMN IF NOT EXISTS translations jsonb;
COMMENT ON COLUMN public.free_lessons.translations IS '언어코드별 {title, summary, description} 번역 (ko/en 제외)';
NOTIFY pgrst, 'reload schema';
