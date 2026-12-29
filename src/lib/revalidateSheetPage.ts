import { revalidatePath, revalidateTag } from 'next/cache';
import { HOME_BOOKS_CACHE_TAG } from '@/lib/home/homeBooks';
import { localeToPath } from '@/lib/seo/hreflang';

/** 첫 화면의 교재·악보집 목록을 다음 방문 때 바로 새로 읽게 한다 */
export function revalidateHomeBooks() {
  revalidateTag(HOME_BOOKS_CACHE_TAG, { expire: 0 });
}

/** Invalidate cached ISR HTML for a drum sheet across all locale URLs. */
export function revalidateDrumSheetPages(slug: string) {
  if (!slug) return;

  const encodedSlug = encodeURIComponent(slug);

  for (const path of Object.values(localeToPath)) {
    revalidatePath(`/${path}/drum-sheet/${encodedSlug}`);
    revalidatePath(`/${path}/drum-sheet/${slug}`);
  }
}
