import { unstable_cache } from 'next/cache';
import { HOME_BOOKS_CACHE_TAG, fetchHomeBookRows, selectHomeBooks, type HomeBooks } from '@/lib/home/homeBooks';
import { createPublicServerClient } from '@/lib/supabase/publicServer';

// 홈 화면(src/_pages/home/page.tsx)과 같은 장르 순서·규칙을 쓴다. 한쪽을 바꾸면 같이 바꾼다.
const GENRE_ORDER = ['가요', '팝', '락', 'CCM', '트로트/성인가요', '재즈', 'J-POP', 'C-POP', 'OST', '드럼솔로', '드럼커버'];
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
}

const load = unstable_cache(
  async (isKorean: boolean): Promise<HomeInitialData> => {
    const supabase = createPublicServerClient();
    const { data, error } = await supabase.from('categories').select('id, name');
    if (error || !data?.length) throw error || new Error('no categories');

    const rank = (name: string) => {
      const i = GENRE_ORDER.indexOf(name);
      return i === -1 ? GENRE_ORDER.length : i;
    };
    const categories = data
      .filter((c) => !EXCLUDED.includes(c.name))
      .sort((a, b) => rank(a.name) - rank(b.name));
    const visible = (name: string) => isKorean || !GLOBAL_HIDDEN.includes(name);
    const latestIds = categories.filter((c) => LATEST_GENRES.includes(c.name) && visible(c.name)).map((c) => c.id);
    const popularGenreId = categories.find((c) => POPULAR_GENRES.includes(c.name) && visible(c.name))?.id || '';

    const [latest, popular] = await Promise.all([
      supabase
        .from('drum_sheets')
        .select(SHEET_FIELDS)
        .eq('is_active', true)
        .in('category_id', latestIds)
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
    ]);
    if (latest.error) throw latest.error;

    return {
      categories,
      latestSheets: latest.data || [],
      popularGenreId,
      popularSheets: (popular.data || []).map((row: any) => row.drum_sheets).filter(Boolean).slice(0, 10),
    };
  },
  ['home-initial-v3'],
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

const loadBookRows = unstable_cache(() => fetchHomeBookRows(createPublicServerClient()), ['home-books-v1'], {
  revalidate: 300,
  tags: [HOME_BOOKS_CACHE_TAG],
});

/** 홈 첫 HTML 에 넣을 교재·악보집. 실패하면 null → 브라우저에서 읽는다 */
export async function loadHomeBooks(locale: string): Promise<HomeBooks | null> {
  try {
    return selectHomeBooks(await loadBookRows(), locale);
  } catch {
    return null;
  }
}
