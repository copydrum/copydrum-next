import type { SupabaseClient } from '@supabase/supabase-js';

export const LESSON_BOOK_CATEGORY_NAME = '드럼레슨';

export interface LessonBookSummary {
  id: string;
  title: string;
  title_translations: Record<string, string> | null;
  artist: string;
  difficulty: string | null;
  thumbnail_url: string | null;
  thumbnail_url_en?: string | null;
  youtube_url: string | null;
  slug: string;
  created_at: string;
  price: number | null;
  page_count: number | null;
  sales_count: number | null;
  categories: { name: string } | null;
}

const LESSON_BOOK_COLUMNS =
  'id, title, title_translations, artist, difficulty, thumbnail_url, thumbnail_url_en, youtube_url, slug, created_at, price, page_count, sales_count, categories ( name )';

/** 많이 팔린 순서. 판매 수가 같으면 낮은 가격, 그다음 먼저 나온 책(VOL.1)이 앞 */
export function compareLessonBooks(
  a: { salesCount: number; price: number; createdAt: string },
  b: { salesCount: number; price: number; createdAt: string },
): number {
  return (
    b.salesCount - a.salesCount ||
    a.price - b.price ||
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

const toSortKey = (book: LessonBookSummary) => ({
  salesCount: book.sales_count ?? 0,
  price: book.price ?? 0,
  createdAt: book.created_at,
});

/**
 * '드럼레슨' 이 기본 카테고리이거나 추가 카테고리로 붙은 교재를 많이 팔린 순서로 가져온다.
 * 지금 판매하는 교재는 기본 카테고리가 '악보집'이고 '드럼레슨'은 추가 카테고리로만 붙어 있다.
 */
export async function fetchLessonBooks(client: SupabaseClient): Promise<LessonBookSummary[]> {
  const { data: category, error: categoryError } = await client
    .from('categories')
    .select('id')
    .eq('name', LESSON_BOOK_CATEGORY_NAME)
    .maybeSingle();
  if (categoryError) throw categoryError;
  if (!category) return [];

  const [primary, tagged] = await Promise.all([
    client.from('drum_sheets').select(LESSON_BOOK_COLUMNS).eq('category_id', category.id).eq('is_active', true),
    client
      .from('drum_sheet_categories')
      .select(`drum_sheets!inner ( ${LESSON_BOOK_COLUMNS} )`)
      .eq('category_id', category.id)
      .eq('drum_sheets.is_active', true),
  ]);
  if (primary.error) throw primary.error;
  if (tagged.error) throw tagged.error;

  const byId = new Map<string, LessonBookSummary>();
  for (const row of (primary.data ?? []) as unknown as LessonBookSummary[]) byId.set(row.id, row);
  for (const row of (tagged.data ?? []) as unknown as { drum_sheets: LessonBookSummary | null }[]) {
    if (row.drum_sheets) byId.set(row.drum_sheets.id, row.drum_sheets);
  }
  return [...byId.values()].sort((a, b) => compareLessonBooks(toSortKey(a), toSortKey(b)));
}
