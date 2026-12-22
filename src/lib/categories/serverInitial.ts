import { createClient } from '@supabase/supabase-js';
import type { CategoriesInitialData } from '@/_pages/categories/page';
import { fetchGenreSheets, parseSaleType } from './genreSheets';

const FIRST_GENRE_KO = '가요';
const FIRST_GENRE_OTHER = '팝';

/**
 * /categories 첫 화면(장르 목록 + 그 장르 곡 목록)을 서버에서 읽는다.
 * 검색·가수·앨범 화면은 브라우저에서 읽던 그대로 둔다(null).
 * 예전에는 첫 HTML 이 메뉴·바닥글뿐이라 구글이 Soft 404 로 판정했다.
 */
export async function loadCategoriesInitialData(
  locale: string,
  params: { category?: string; search?: string; artist?: string; album?: string; type?: string },
): Promise<CategoriesInitialData | null> {
  if (params.search?.trim() || params.artist || params.album) return null;
  // 구매 후 제작 목록은 천 곡이 넘기도 해서 첫 HTML 에 싣지 않고 브라우저에서 읽는다
  if (parseSaleType(params.type) === 'made') return null;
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

    const { sheets, hasMade } = await fetchGenreSheets(supabase, category.id);

    return { categories, sheets, categoryParam, hasMade };
  } catch {
    return null;
  }
}
