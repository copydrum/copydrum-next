import { createClient } from '@supabase/supabase-js';
import type { CategoriesInitialData } from '@/_pages/categories/page';
import { fetchGenrePage, genreQueryKey, readGenreQuery } from './genreSheets';

const FIRST_GENRE_KO = '가요';
const FIRST_GENRE_OTHER = '팝';

/**
 * /categories 장르 화면(장르 목록 + 지금 쪽의 곡)을 서버에서 읽는다. 쪽·정렬·필터를 바꿀 때마다 그 쪽만 다시 읽는다.
 * 검색·가수·앨범 화면은 브라우저에서 읽던 그대로 둔다(null).
 * 예전에는 첫 HTML 이 메뉴·바닥글뿐이라 구글이 Soft 404 로 판정했다.
 */
export async function loadCategoriesInitialData(
  locale: string,
  params: Record<string, string | undefined>,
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

    const category = params.category
      ? categories.find((c) => c.slug === params.category || c.id === params.category)
      : categories.find((c) => c.name === (locale === 'ko' ? FIRST_GENRE_KO : FIRST_GENRE_OTHER));
    if (!category) return null;
    const categoryParam = params.category || category.slug || category.id;

    const query = readGenreQuery((key) => params[key], categoryParam);
    const { sheets, total } = await fetchGenrePage(supabase, categories, category, query, locale);

    return { categories, sheets, total, categoryParam, queryKey: genreQueryKey(query) };
  } catch {
    return null;
  }
}
