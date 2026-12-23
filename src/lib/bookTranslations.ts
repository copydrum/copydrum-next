/** 교재·악보집의 제목·소개 글은 한국어 원문 + { 언어코드: 번역 } 으로 저장한다 */
export type Translations = Record<string, string> | null | undefined;

/** 한국어·영어를 뺀 번역 대상 언어 수 (languages.ts 의 17개 - 2) */
export const BOOK_TRANSLATION_LANGUAGES = [
  'ja', 'zh-CN', 'zh-TW', 'de', 'fr', 'es', 'vi', 'th', 'hi', 'id', 'pt', 'ru', 'it', 'tr', 'uk',
] as const;

/** 한국어면 원문, 아니면 그 언어 번역 → 영어 → 원문 순서로 고른다 */
export function pickTranslation(translations: Translations, language: string, original: string): string {
  if (language === 'ko') return original;
  return translations?.[language]?.trim() || translations?.en?.trim() || original;
}

/** 영어만 바꾸고 다른 언어 번역은 그대로 둔다 (관리자 수정 저장용) */
export function withEnglish(existing: Translations, english: string): Record<string, string> | null {
  const next: Record<string, string> = { ...(existing ?? {}) };
  const en = english.trim();
  if (en) next.en = en;
  else delete next.en;
  return Object.keys(next).length > 0 ? next : null;
}

export function countBookTranslations(translations: Translations): number {
  return BOOK_TRANSLATION_LANGUAGES.filter((lang) => translations?.[lang]?.trim()).length;
}
