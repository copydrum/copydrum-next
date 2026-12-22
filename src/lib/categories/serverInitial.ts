import { createClient } from '@supabase/supabase-js';
import type { CategoriesInitialData } from '@/_pages/categories/page';

// 브라우저 목록과 같은 칸·같은 개수 (src/_pages/categories/page.tsx 의 loadDrumSheets 와 맞춘다)
const SHEET_SELECT =
  'id, title, artist, difficulty, price, category_id, tempo, pdf_url, preview_image_url, youtube_url, is_featured, created_at, thumbnail_url, album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total, categories (name), drum_sheet_categories (category_id)';
const JUNCTION_SHEET_SELECT = `
  drum_sheets!inner (
    id, title, artist, difficulty, price, category_id, tempo, pdf_url,
    preview_image_url, youtube_url, is_featured, created_at, thumbnail_url,
    album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total,
    categories (name)
  )
`;
const CATEGORY_FETCH_LIMIT = 21 * 10 * 2;
const FIRST_GENRE_KO = '가요';
const FIRST_GENRE_OTHER = '팝';

/**
 * /categories 첫 화면(장르 목록 + 그 장르 곡 목록)을 서버에서 읽는다.
 * 검색·가수·앨범 화면은 브라우저에서 읽던 그대로 둔다(null).
 * 예전에는 첫 HTML 이 메뉴·바닥글뿐이라 구글이 Soft 404 로 판정했다.
 */
export async function loadCategoriesInitialData(
  locale: string,
  params: { category?: string; search?: string; artist?: string; album?: string },
): Promise<CategoriesInitialData | null> {
  if (params.search?.trim() || params.artist || params.album) return null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return null;

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: categories, error } = await supabase
      .from('categories')
      .select('id, name, description, slug')
      .order('name');
    if (error || !categories || categories.length === 0) return null;

    let category = params.category
      ? categories.find((c) => c.slug === params.category || c.id === params.category)
      : categories.find((c) => c.name === (locale === 'ko' ? FIRST_GENRE_KO : FIRST_GENRE_OTHER));
    if (!category) return null;
    const categoryParam = params.category || category.slug || category.id;

    const [primary, junction] = await Promise.all([
      supabase
        .from('drum_sheets')
        .select(SHEET_SELECT)
        .eq('is_active', true)
        .eq('category_id', category.id)
        // 목록은 장르마다 210곡까지라, 선주문 곡이 바로 받을 수 있는 곡을 밀어내지 않게 뒤로 보낸다 ('INSTANT' < 'PREORDER')
        .order('sales_type')
        .order('created_at', { ascending: false })
        .limit(CATEGORY_FETCH_LIMIT),
      supabase
        .from('drum_sheet_categories')
        .select(JUNCTION_SHEET_SELECT)
        .eq('category_id', category.id)
        .eq('drum_sheets.is_active', true),
    ]);
    if (primary.error && junction.error) return null;

    const sheetMap = new Map<string, any>();
    const junctionSheets = (junction.data || []).map((row: any) => row.drum_sheets).filter(Boolean);
    for (const sheet of [...(primary.data || []), ...junctionSheets]) {
      if (sheet?.id && !sheetMap.has(sheet.id)) sheetMap.set(sheet.id, sheet);
    }
    const sheets = Array.from(sheetMap.values())
      .sort(
        (a: any, b: any) =>
          Number(a.sales_type === 'PREORDER') - Number(b.sales_type === 'PREORDER') ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, 21 * 10);

    return { categories, sheets, categoryParam };
  } catch {
    return null;
  }
}
