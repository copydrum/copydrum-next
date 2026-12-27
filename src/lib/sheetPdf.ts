import { adminCustomOrderFileHref } from './customOrderDownload';

/** 유료 악보 PDF 가 들어가는 비공개 버킷. 고객은 서명 주소로만 받는다. */
export const SHEET_PDF_BUCKET = 'sheet-pdfs';
/** 예전에 PDF 를 함께 넣어 두던 공개 버킷 (지금은 썸네일·미리보기 그림용) */
export const LEGACY_SHEET_BUCKET = 'drum-sheets';

/**
 * drum_sheets.pdf_url 에서 버킷 안의 경로만 꺼낸다.
 * 예전 곡은 공개 버킷의 전체 주소, 새 곡은 경로(pdfs/...)만 저장돼 있다. 우리 버킷이 아니면 null.
 */
export function getSheetPdfPath(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return value.replace(/^\/+/, '') || null;

  try {
    const segments = new URL(value).pathname.split('/').filter(Boolean);
    const index = segments.findIndex((segment) => segment === SHEET_PDF_BUCKET || segment === LEGACY_SHEET_BUCKET);
    if (index < 0 || index === segments.length - 1) return null;
    return decodeURIComponent(segments.slice(index + 1).join('/'));
  } catch {
    return null;
  }
}

/** 영어판 PDF 의 파일 이름과 첨부 이름에 쓰는 제목 */
export const englishEditionTitle = (title: string | null | undefined) => `${title?.trim() ?? ''} (English)`.trim();

/** 관리자 화면에서 PDF 를 열거나 읽을 주소. 주문제작 완성본도 열리며, 우리 버킷 파일이 아니면 원래 주소를 쓴다. */
export const adminSheetPdfHref = (raw: string): string => {
  const path = getSheetPdfPath(raw);
  return path ? `/api/admin/sheet-pdf?path=${encodeURIComponent(path)}` : adminCustomOrderFileHref(raw);
};
