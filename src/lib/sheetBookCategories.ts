import { DRUM_LESSON_BOOKS_PUBLIC_ENABLED } from '@/config/featureFlags';

/** 악보집 장르(서브카테고리). DB categories.name 과 1:1 */
export const SHEET_BOOK_GENRE_NAMES = [
  '가요',
  '팝',
  '락',
  '재즈',
  'J-POP',
  'OST',
  '드럼솔로',
  '드럼커버',
  '드럼레슨',
] as const;

export type SheetBookGenreName = (typeof SHEET_BOOK_GENRE_NAMES)[number];

/** i18n: sheetBooks.genres.* 또는 categoriesPage.categories.* 키 */
export const SHEET_BOOK_GENRE_I18N_KEYS: Record<SheetBookGenreName, string> = {
  가요: 'kpop',
  팝: 'pop',
  락: 'rock',
  재즈: 'jazz',
  'J-POP': 'jpop',
  OST: 'ost',
  드럼솔로: 'drumSolo',
  드럼커버: 'drumCover',
  드럼레슨: 'drumLesson',
};

export const SHEET_BOOK_MAIN_CATEGORY_NAME = '악보집';

/** '드럼레슨'이 붙은 책은 드럼레슨 교재 화면에서 팔므로, 교재가 보이는 동안 악보집 목록에서는 뺀다 */
export const isSoldAsLessonBook = (genres: string[]): boolean =>
  DRUM_LESSON_BOOKS_PUBLIC_ENABLED && genres.includes('드럼레슨');
