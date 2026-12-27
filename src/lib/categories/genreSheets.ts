import type { SupabaseClient } from '@supabase/supabase-js';
import { convertFromKrw, getSiteCurrency } from '../currency';
import { SHEET_BOOK_MAIN_CATEGORY_NAME } from '../sheetBookCategories';

// 장르 목록 조회. 서버(serverInitial.ts)와 브라우저(_pages/categories/page.tsx, 서버가 실패했을 때)가 같이 쓴다.
// 한 번에 한 쪽만 읽는다. 정렬·필터도 DB 에서 하므로 장르의 모든 곡이 대상이고, 곡이 늘어도 받는 양은 같다.
const SHEET_COLUMNS =
  'id, title, artist, difficulty, price, category_id, tempo, preview_image_url, youtube_url, is_featured, created_at, thumbnail_url, thumbnail_url_en, album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total, categories (name)';
export const SHEET_SELECT = `${SHEET_COLUMNS}, drum_sheet_categories (category_id)`;

/** 영상 카드로 보여 주는 장르 */
export const isVideoGenre = (name: string | null | undefined): boolean => name === '드럼솔로' || name === '드럼커버';

/** 한 쪽에 보여 주는 곡 수. 영상 카드는 PC 에서 3칸씩이라 21곡 */
export const genrePageSize = (name: string | null | undefined): number => (isVideoGenre(name) ? 21 : 20);

/** 책을 그대로 보여 주는 장르. 나머지 장르는 낱장 악보만 보여 준다 */
const BOOK_LIST_CATEGORY_NAMES = [SHEET_BOOK_MAIN_CATEGORY_NAME, '드럼레슨'];

/** DB 에는 난이도가 한국어로 저장돼 있다 */
const DIFFICULTY_DB_VALUES: Record<string, string> = { beginner: '초급', intermediate: '중급', advanced: '고급' };

const GENRE_SORTS = ['newest', 'oldest', 'popular', 'price-low', 'price-high'];

/** 장르 화면 주소에 담긴 조건 */
export interface GenreQuery {
  /** slug 또는 id */
  category: string;
  page: number;
  sort: string;
  difficulty: string;
  priceMin: string;
  priceMax: string;
}

export interface GenrePage {
  sheets: any[];
  /** 조건에 맞는 전체 곡 수 */
  total: number;
}

export function readGenreQuery(get: (key: string) => string | null | undefined, defaultCategory = ''): GenreQuery {
  const page = parseInt(get('page') || '1', 10);
  const sort = get('sort') || '';
  const difficulty = get('difficulty') || '';
  return {
    category: get('category') || defaultCategory,
    page: Number.isNaN(page) || page < 1 ? 1 : page,
    sort: GENRE_SORTS.includes(sort) ? sort : 'newest',
    difficulty: difficulty === 'all' ? '' : difficulty,
    priceMin: get('priceMin') || '',
    priceMax: get('priceMax') || '',
  };
}

/** 서버가 보낸 쪽이 지금 주소의 조건과 같은지 비교하는 값 */
export const genreQueryKey = (query: GenreQuery): string =>
  JSON.stringify([query.category, query.page, query.sort, query.difficulty, query.priceMin, query.priceMax]);

/** 화면에 보이는 통화로 적은 금액을 원화로 바꾼다 */
function toKrw(value: string, locale: string): number | null {
  const amount = parseFloat(value);
  if (Number.isNaN(amount)) return null;
  return Math.round(amount / convertFromKrw(1, getSiteCurrency(undefined, locale), locale));
}

/** 장르 화면의 한 쪽. 바로 받는 곡과 구매 후 제작 곡을 나누지 않는다 */
export async function fetchGenrePage(
  supabase: SupabaseClient,
  categories: { id: string; name: string }[],
  category: { id: string; name: string },
  query: GenreQuery,
  locale: string,
): Promise<GenrePage> {
  // 이 장르에 등록된 곡 + 다른 장르에 등록됐지만 이 장르에도 연결된 곡.
  // 악보집·교재에 붙은 장르는 악보집 화면의 장르 탭에 쓰는 것이라, 낱장 악보 목록에서는 책을 뺀다
  const bookCategoryId = BOOK_LIST_CATEGORY_NAMES.includes(category.name)
    ? undefined
    : categories.find((c) => c.name === SHEET_BOOK_MAIN_CATEGORY_NAME)?.id;
  const linkedCondition = bookCategoryId
    ? `and(linked.not.is.null,category_id.neq.${bookCategoryId})`
    : 'linked.not.is.null';

  const build = (headOnly: boolean) => {
    let request = supabase
      .from('drum_sheets')
      .select(`${SHEET_COLUMNS}, linked:drum_sheet_categories (category_id)`, { count: 'exact', head: headOnly })
      .eq('is_active', true)
      .eq('linked.category_id', category.id)
      .or(`category_id.eq.${category.id},${linkedCondition}`);
    if (query.difficulty) request = request.eq('difficulty', DIFFICULTY_DB_VALUES[query.difficulty] ?? query.difficulty);
    const min = toKrw(query.priceMin, locale);
    const max = toKrw(query.priceMax, locale);
    if (min !== null) request = request.gte('price', min);
    if (max !== null) request = request.lte('price', max);
    return request;
  };

  let request = build(false);
  if (query.sort === 'popular') {
    // 판매 수 많은 순 → 최근 7일 조회수 → 전체 조회수
    request = request
      .order('sales_count', { ascending: false })
      .order('view_count_7d', { ascending: false })
      .order('view_count_total', { ascending: false });
  } else if (query.sort === 'price-low' || query.sort === 'price-high') {
    request = request.order('price', { ascending: query.sort === 'price-low' });
  }
  const pageSize = genrePageSize(category.name);
  const from = (query.page - 1) * pageSize;
  // 값이 같은 곡의 순서가 쪽마다 달라지면 곡이 겹치거나 빠지므로 마지막은 항상 id 로 정한다
  const { data, count, error } = await request
    .order('created_at', { ascending: query.sort === 'oldest' })
    .order('id', { ascending: true })
    .range(from, from + pageSize - 1);

  if (error) {
    // 마지막 쪽보다 뒤를 열면 곡 대신 오류가 온다. 곡 수만 알려 주면 화면이 마지막 쪽으로 옮긴다
    if (error.code !== 'PGRST103') throw error;
    const head = await build(true);
    if (head.error) throw head.error;
    return { sheets: [], total: head.count ?? 0 };
  }
  return { sheets: ((data as any[]) || []).map(({ linked: _linked, ...sheet }) => sheet), total: count ?? 0 };
}
