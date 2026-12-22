import { createServiceRoleClient } from '@/lib/supabase/admin';
import { LEGACY_SHEET_BUCKET, SHEET_PDF_BUCKET, getSheetPdfPath } from '@/lib/sheetPdf';

/**
 * 악보 PDF 의 서명 주소를 만든다. 비공개 버킷을 먼저 찾고, 아직 옮기지 않은 파일은 예전 버킷에서 찾는다.
 * 서버 전용이며 구매 여부는 부르는 쪽에서 확인해야 한다.
 */
export async function signSheetPdf(
  raw: string | null | undefined,
  options: { expiresIn?: number; download?: string } = {},
): Promise<string | null> {
  const path = getSheetPdfPath(raw);
  if (!path) return null;

  const { storage } = createServiceRoleClient();
  let lastError: unknown;
  for (const bucket of [SHEET_PDF_BUCKET, LEGACY_SHEET_BUCKET]) {
    const { data, error } = await storage
      .from(bucket)
      .createSignedUrl(path, options.expiresIn ?? 60, options.download ? { download: options.download } : undefined);
    if (data?.signedUrl) return data.signedUrl;
    lastError = error;
  }
  console.error('[sheetPdf] 서명 주소 발급 실패:', path, lastError);
  return null;
}

export const sheetPdfFileName = (sheet: { title?: string | null; artist?: string | null }, fallback: string) => {
  const name = [sheet.artist, sheet.title].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\r\n]+/g, '_');
  return `${name || fallback}.pdf`;
};
