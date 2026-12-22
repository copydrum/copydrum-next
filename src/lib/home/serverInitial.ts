import { unstable_cache } from 'next/cache';
import { createPublicServerClient } from '@/lib/supabase/publicServer';
import { koreanDay, sortMadeAfterPurchase } from '@/lib/categories/genreSheets';

// 홈 화면(src/_pages/home/page.tsx)과 같은 장르 순서·규칙을 쓴다. 한쪽을 바꾸면 같이 바꾼다.
const GENRE_ORDER = ['가요', '팝', '락', 'CCM', '트로트/성인가요', '재즈', 'J-POP', 'OST', '드럼솔로', '드럼커버'];
const EXCLUDED = ['드럼레슨', '악보집', '루디먼트', '드럼테크닉', '기초/입문', '리듬패턴', '필인'];
const LATEST_GENRES = ['가요', '팝', '락', '재즈', 'J-POP', 'OST'];
const POPULAR_GENRES = ['가요', '팝', '락'];
const GLOBAL_HIDDEN = ['가요', '트로트/성인가요', 'CCM', 'OST'];
const SHEET_FIELDS =
  'id, title, artist, price, thumbnail_url, youtube_url, category_id, slug, sales_type, created_at';

export interface HomeInitialData {
  categories: { id: string; name: string }[];
  latestSheets: any[];
  popularGenreId: string;
  popularSheets: any[];
  /** 구매 후 제작하는 악보 (없으면 칸을 보여 주지 않는다) */
  madeSheets: any[];
  /** '더보기'로 열 장르 */
  madeCategoryParam: string;
}

const MADE_COUNT = 12;

/** 최근에 등록한 날부터, 같은 날 등록한 곡끼리는 많이 본 순으로 12곡 */
async function loadMadeSheets(supabase: ReturnType<typeof createPublicServerClient>, categoryIds: string[]) {
  const picked: any[] = [];
  let before: string | null = null;
  // 하루에 천 곡 넘게 올리기도 해서 날짜별로 많이 본 곡만 읽는다
  while (picked.length < MADE_COUNT) {
    const base = () => {
      const query = supabase
        .from('drum_sheets')
        .select(`${SHEET_FIELDS}, view_count_total`)
        .eq('is_active', true)
        .eq('sales_type', 'PREORDER')
        .in('category_id', categoryIds);
      return before ? query.lt('created_at', before) : query;
    };
    const { data: newest, error } = await base().order('created_at', { ascending: false }).limit(1);
    if (error || !newest?.length) break;
    const dayStart = new Date(`${koreanDay((newest[0] as any).created_at)}T00:00:00+09:00`).toISOString();
    const { data } = await base()
      .gte('created_at', dayStart)
      .order('view_count_total', { ascending: false, nullsFirst: false })
      .order('created_at')
      .limit(MADE_COUNT - picked.length);
    if (!data?.length) break;
    picked.push(...sortMadeAfterPurchase(data as any[]));
    before = dayStart;
  }
  return picked;
}

const load = unstable_cache(
  async (isKorean: boolean): Promise<HomeInitialData> => {
    const supabase = createPublicServerClient();
    const { data, error } = await supabase.from('categories').select('id, name, slug');
    if (error || !data?.length) throw error || new Error('no categories');

    const rank = (name: string) => {
      const i = GENRE_ORDER.indexOf(name);
      return i === -1 ? GENRE_ORDER.length : i;
    };
    const sortedCategories = data
      .filter((c) => !EXCLUDED.includes(c.name))
      .sort((a, b) => rank(a.name) - rank(b.name));
    const categories = sortedCategories.map(({ id, name }) => ({ id, name }));
    const visible = (name: string) => isKorean || !GLOBAL_HIDDEN.includes(name);
    const latestIds = categories.filter((c) => LATEST_GENRES.includes(c.name) && visible(c.name)).map((c) => c.id);
    const popularGenreId = categories.find((c) => POPULAR_GENRES.includes(c.name) && visible(c.name))?.id || '';

    const visibleIds = categories.filter((c) => visible(c.name)).map((c) => c.id);
    const [latest, popular, madeSheets] = await Promise.all([
      supabase
        .from('drum_sheets')
        .select(SHEET_FIELDS)
        .eq('is_active', true)
        .in('category_id', latestIds)
        .or('sales_type.is.null,sales_type.neq.PREORDER') // 최신 악보에는 바로 받을 수 있는 곡만
        .order('created_at', { ascending: false })
        .limit(12),
      supabase
        .from('drum_sheet_categories')
        .select(`popularity_rank, drum_sheets!inner (${SHEET_FIELDS})`)
        .eq('category_id', popularGenreId)
        .eq('drum_sheets.is_active', true)
        .gte('popularity_rank', 1)
        .lte('popularity_rank', 10)
        .order('popularity_rank', { ascending: true }),
      loadMadeSheets(supabase, visibleIds),
    ]);
    if (latest.error) throw latest.error;
    const madeCategory = sortedCategories.find((c) => c.id === madeSheets[0]?.category_id);

    return {
      categories,
      latestSheets: latest.data || [],
      popularGenreId,
      popularSheets: (popular.data || []).map((row: any) => row.drum_sheets).filter(Boolean).slice(0, 10),
      madeSheets,
      madeCategoryParam: madeCategory?.slug || madeCategory?.id || '',
    };
  },
  ['home-initial-v2'],
  { revalidate: 300 },
);

/**
 * 홈 첫 HTML 에 넣을 최신·인기 악보. 브라우저가 열린 뒤 최신 내용으로 다시 읽으므로 5분 캐시여도 된다.
 * 실패하면 null → 예전처럼 브라우저에서만 읽는다.
 */
export async function loadHomeInitialData(locale: string): Promise<HomeInitialData | null> {
  try {
    return await load(locale === 'ko');
  } catch {
    return null;
  }
}
