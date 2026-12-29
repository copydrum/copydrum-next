/** 교재·악보집은 영어판 표지·미리보기를 따로 둘 수 있다. 비어 있으면 원래(한국어판) 그림을 쓴다 */
export interface EnglishBookImages {
  thumbnail_url?: string | null;
  thumbnail_url_en?: string | null;
  preview_image_url?: string | null;
  preview_image_url_en?: string | null;
}

const isKorean = (language: string | null | undefined) => (language ?? 'ko').toLowerCase().startsWith('ko');

/** 그 언어 사이트에서 보여 줄 표지 */
export function pickCover(sheet: EnglishBookImages | null | undefined, language: string | null | undefined): string | null {
  return (!isKorean(language) && sheet?.thumbnail_url_en) || sheet?.thumbnail_url || null;
}

/** 그 언어 사이트에서 보여 줄 미리보기 */
export function pickPreview(sheet: EnglishBookImages | null | undefined, language: string | null | undefined): string | null {
  return (!isKorean(language) && sheet?.preview_image_url_en) || sheet?.preview_image_url || null;
}

export interface BookInsideImages {
  inside_images?: string[] | null;
  inside_images_en?: string[] | null;
}

/** 그 언어 사이트에서 표지 뒤에 넘겨 볼 책속 그림(차례·본문 몇 쪽) */
export function pickInsideImages(sheet: BookInsideImages | null | undefined, language: string | null | undefined): string[] {
  const english = sheet?.inside_images_en ?? [];
  return !isKorean(language) && english.length > 0 ? english : (sheet?.inside_images ?? []);
}
