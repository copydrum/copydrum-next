import type { SupabaseClient } from '@supabase/supabase-js';
import { SHEET_BOOK_MAIN_CATEGORY_NAME } from '../sheetBookCategories';

// 장르 목록 조회. 서버 첫 화면(serverInitial.ts)과 브라우저(_pages/categories/page.tsx)가 같이 쓴다.
const SHEET_COLUMNS =
  'id, title, artist, difficulty, price, category_id, tempo, preview_image_url, youtube_url, is_featured, created_at, thumbnail_url, album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total, categories (name)';
export const SHEET_SELECT = `${SHEET_COLUMNS}, drum_sheet_categories (category_id)`;

/** 장르마다 최신 210곡까지 보여 준다 */
export const GENRE_LIST_LIMIT = 21 * 10;

/** 영상 카드로 보여 주는 장르. 곡 수가 많지 않아 제한 없이 전부 보여 준다 */
export const isVideoGenre = (name: string | null | undefined): boolean => name === '드럼솔로' || name === '드럼커버';
const VIDEO_GENRE_LIMIT = 1000;

/** 책을 그대로 보여 주는 장르. 나머지 장르는 낱장 악보만 보여 준다 */
const BOOK_LIST_CATEGORY_NAMES = [SHEET_BOOK_MAIN_CATEGORY_NAME, '드럼레슨'];

/** 장르 화면의 곡 목록. 바로 받는 곡과 구매 후 제작 곡을 나누지 않고 최근에 올린 순서대로 */
export async function fetchGenreSheets(
  supabase: SupabaseClient,
  categoryId: string,
  categoryName?: string | null,
): Promise<any[]> {
  const limit = isVideoGenre(categoryName) ? VIDEO_GENRE_LIMIT : GENRE_LIST_LIMIT;
  const [primary, linked] = await Promise.all([
    supabase
      .from('drum_sheets')
      .select(SHEET_SELECT)
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .order('created_at', { ascending: false })
      .limit(limit),
    // 다른 장르에 등록됐지만 이 장르에도 연결된 곡
    supabase
      .from('drum_sheet_categories')
      .select(`categories (name), drum_sheets!inner (${SHEET_COLUMNS})`)
      .eq('category_id', categoryId)
      .eq('drum_sheets.is_active', true),
  ]);
  if (primary.error && linked.error) throw primary.error;

  const map = new Map<string, any>();
  // 악보집·교재에 붙은 장르는 악보집 화면의 장르 탭에 쓰는 것이라, 낱장 악보 목록에서는 책을 뺀다
  const linkedSheets = ((linked.data as any[]) || [])
    .filter(
      (row) =>
        BOOK_LIST_CATEGORY_NAMES.includes(row.categories?.name) ||
        row.drum_sheets?.categories?.name !== SHEET_BOOK_MAIN_CATEGORY_NAME,
    )
    .map((row) => row.drum_sheets);
  for (const sheet of [...((primary.data as any[]) || []), ...linkedSheets]) {
    if (sheet?.id && !map.has(sheet.id)) map.set(sheet.id, sheet);
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);
}
