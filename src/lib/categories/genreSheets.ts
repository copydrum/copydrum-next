import type { SupabaseClient } from '@supabase/supabase-js';

// 장르 목록 조회. 서버 첫 화면(serverInitial.ts)과 브라우저(_pages/categories/page.tsx)가 같이 쓴다.
const SHEET_COLUMNS =
  'id, title, artist, difficulty, price, category_id, tempo, preview_image_url, youtube_url, is_featured, created_at, thumbnail_url, album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total, categories (name)';
export const SHEET_SELECT = `${SHEET_COLUMNS}, drum_sheet_categories (category_id)`;

/** 장르마다 최신 210곡까지 보여 준다 */
export const GENRE_LIST_LIMIT = 21 * 10;

/** 장르 화면의 곡 목록. 바로 받는 곡과 구매 후 제작 곡을 나누지 않고 최근에 올린 순서대로 */
export async function fetchGenreSheets(supabase: SupabaseClient, categoryId: string): Promise<any[]> {
  const [primary, linked] = await Promise.all([
    supabase
      .from('drum_sheets')
      .select(SHEET_SELECT)
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .order('created_at', { ascending: false })
      .limit(GENRE_LIST_LIMIT),
    // 다른 장르에 등록됐지만 이 장르에도 연결된 곡
    supabase
      .from('drum_sheet_categories')
      .select(`drum_sheets!inner (${SHEET_COLUMNS})`)
      .eq('category_id', categoryId)
      .eq('drum_sheets.is_active', true),
  ]);
  if (primary.error && linked.error) throw primary.error;

  const map = new Map<string, any>();
  const linkedSheets = (linked.data || []).map((row: any) => row.drum_sheets);
  for (const sheet of [...((primary.data as any[]) || []), ...linkedSheets]) {
    if (sheet?.id && !map.has(sheet.id)) map.set(sheet.id, sheet);
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, GENRE_LIST_LIMIT);
}
