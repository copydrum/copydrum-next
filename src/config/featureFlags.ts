/**
 * 고객-facing 사이트에서 컬렉션(악보모음집) 노출 여부.
 * false: 메뉴·홈·사이트맵에서 숨김 (/collections URL·관리자·기존 구매자 다운로드는 유지)
 */
export const COLLECTIONS_PUBLIC_ENABLED = true;

/**
 * 고객-facing 사이트에서 악보집(PDF 통합본) 노출 여부.
 * false: 메뉴·홈·사이트맵에서 숨김 (/sheet-books URL·관리자·기존 구매자 다운로드는 유지)
 */
export const SHEET_BOOKS_PUBLIC_ENABLED = false;

/**
 * 고객-facing 사이트에서 드럼레슨 교재(/free-sheets) 노출 여부.
 * false: 메뉴·홈·사이트맵에서 숨김 (/free-sheets URL·관리자·기존 구매자 다운로드는 유지)
 */
export const DRUM_LESSON_BOOKS_PUBLIC_ENABLED = false;

/**
 * 고객-facing 사이트에서 무료 드럼 레슨 코너(/free-lessons) 노출 여부.
 * false: 메뉴·홈·사이트맵에서 숨김 (/free-lessons URL·관리자 등록은 유지)
 */
export const FREE_LESSONS_PUBLIC_ENABLED = true;

/**
 * 고객-facing 사이트에서 나만의 악보집(/my-book) 노출 여부.
 * 원화 결제만 지원하므로 한국어(ko) 사이트에서만 노출한다. isMyBookVisible 로 판단.
 * 2026-12-07 출시 후 고객 주문이 없어 숨김 (/my-book URL·관리자 수동 제작·기존 구매자 다운로드는 유지).
 */
export const MY_BOOK_PUBLIC_ENABLED = false;

export const isMyBookVisible = (locale: string | null | undefined): boolean =>
  MY_BOOK_PUBLIC_ENABLED && (locale ?? '').toLowerCase().startsWith('ko');

/**
 * 무료 레슨 PDF 를 받은 사람에게 보이는 후원("Buy me a coffee") 버튼의 주소.
 * 빈 값이면 버튼이 나오지 않는다. 해외 방문자용이라 한국어(ko) 사이트에는 보이지 않는다. getLessonSupportUrl 로 판단.
 */
export const LESSON_SUPPORT_URL: string = 'https://buymeacoffee.com/copydrum';

export const getLessonSupportUrl = (locale: string | null | undefined): string | null =>
  LESSON_SUPPORT_URL.startsWith('https://') && !(locale ?? '').toLowerCase().startsWith('ko')
    ? LESSON_SUPPORT_URL
    : null;
