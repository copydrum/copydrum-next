import type { SupabaseClient } from '@supabase/supabase-js';

// 장르 목록 조회. 서버 첫 화면(serverInitial.ts)과 브라우저(_pages/categories/page.tsx)가 같이 쓴다.
const SHEET_COLUMNS =
  'id, title, artist, difficulty, price, category_id, tempo, preview_image_url, youtube_url, is_featured, created_at, thumbnail_url, album_name, page_count, slug, sales_type, sales_count, view_count_7d, view_count_total, categories (name)';
export const SHEET_SELECT = `${SHEET_COLUMNS}, drum_sheet_categories (category_id)`;

/** '전체'·'바로 받기'는 장르마다 최신 210곡까지 보여 준다 */
export const GENRE_LIST_LIMIT = 21 * 10;
const FETCH_LIMIT = GENRE_LIST_LIMIT * 2;
/** DB 가 한 번에 돌려주는 최대 줄 수 */
const DB_PAGE = 1000;

/** 화면 위 버튼: 전체 | 바로 받기 | 구매 후 제작 (주소의 ?type=) */
export type SaleTypeFilter = '' | 'instant' | 'made';
export const parseSaleType = (value: string | null | undefined): SaleTypeFilter =>
  value === 'instant' || value === 'made' ? value : '';

interface OrderableSheet {
  id: string;
  created_at: string;
  view_count_total?: number | null;
}

/** 한국 날짜 (2026-12-22) */
export const koreanDay = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);

/** 구매 후 제작하는 곡의 기본 순서: 최근 등록일 먼저, 같은 날 등록한 곡끼리는 많이 본 순, 그것도 같으면 먼저 올린 순 */
export function sortMadeAfterPurchase<T extends OrderableSheet>(sheets: T[]): T[] {
  return sheets
    .map((sheet) => ({ sheet, day: koreanDay(sheet.created_at), time: new Date(sheet.created_at).getTime() }))
    .sort(
      (a, b) =>
        b.day.localeCompare(a.day) ||
        (b.sheet.view_count_total ?? 0) - (a.sheet.view_count_total ?? 0) ||
        a.time - b.time ||
        a.sheet.id.localeCompare(b.sheet.id),
    )
    .map(({ sheet }) => sheet);
}

function mergeById(primary: any[], linked: any[]): any[] {
  const map = new Map<string, any>();
  for (const sheet of [...primary, ...linked]) {
    if (sheet?.id && !map.has(sheet.id)) map.set(sheet.id, sheet);
  }
  return Array.from(map.values());
}

/** 다른 장르에 등록됐지만 이 장르에도 연결된 곡 */
const linkedSheets = (supabase: SupabaseClient, categoryId: string) =>
  supabase
    .from('drum_sheet_categories')
    .select(`drum_sheets!inner (${SHEET_COLUMNS})`)
    .eq('category_id', categoryId)
    .eq('drum_sheets.is_active', true);
const unwrap = (rows: any[] | null) => (rows || []).map((row: any) => row.drum_sheets).filter(Boolean);

/** 이 장르의 구매 후 제작 곡 전부 (개수 제한 없음) */
async function fetchMadeSheets(supabase: SupabaseClient, categoryId: string): Promise<any[]> {
  const page = (from: number, withCount: boolean) =>
    supabase
      .from('drum_sheets')
      .select(SHEET_SELECT, withCount ? { count: 'exact' } : undefined)
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .eq('sales_type', 'PREORDER')
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, from + DB_PAGE - 1);

  const [first, linked] = await Promise.all([
    page(0, true),
    linkedSheets(supabase, categoryId).eq('drum_sheets.sales_type', 'PREORDER'),
  ]);
  if (first.error) throw first.error;
  const starts: number[] = [];
  for (let from = DB_PAGE; from < (first.count ?? 0); from += DB_PAGE) starts.push(from);
  const rest = await Promise.all(starts.map((from) => page(from, false)));
  const failed = rest.find((result) => result.error);
  if (failed?.error) throw failed.error;
  return sortMadeAfterPurchase(
    mergeById([first, ...rest].flatMap((result) => (result.data as any[]) || []), unwrap(linked.data)),
  );
}

/**
 * 장르 화면의 곡 목록. madeOnly 면 구매 후 제작 곡만 끝까지, 아니면 최신 210곡(바로 받을 수 있는 곡 먼저).
 * hasMade: 이 장르에 구매 후 제작 곡이 있는지 (없으면 버튼을 보여 주지 않는다)
 */
export async function fetchGenreSheets(
  supabase: SupabaseClient,
  categoryId: string,
  madeOnly = false,
): Promise<{ sheets: any[]; hasMade: boolean }> {
  if (madeOnly) {
    const sheets = await fetchMadeSheets(supabase, categoryId);
    if (sheets.length > 0) return { sheets, hasMade: true };
  }

  const [primary, linked, made] = await Promise.all([
    supabase
      .from('drum_sheets')
      .select(SHEET_SELECT)
      .eq('is_active', true)
      .eq('category_id', categoryId)
      // 210곡까지라, 구매 후 제작 곡이 바로 받을 수 있는 곡을 밀어내지 않게 뒤로 보낸다 ('INSTANT' < 'PREORDER')
      .order('sales_type')
      .order('created_at', { ascending: false })
      .limit(FETCH_LIMIT),
    linkedSheets(supabase, categoryId),
    supabase
      .from('drum_sheets')
      .select('id')
      .eq('is_active', true)
      .eq('category_id', categoryId)
      .eq('sales_type', 'PREORDER')
      .limit(1),
  ]);
  if (primary.error && linked.error) throw primary.error;

  const merged = mergeById((primary.data as any[]) || [], unwrap(linked.data));
  const isMade = (sheet: any) => sheet.sales_type === 'PREORDER';
  return {
    sheets: merged
      .sort(
        (a, b) =>
          Number(isMade(a)) - Number(isMade(b)) || new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .slice(0, GENRE_LIST_LIMIT),
    hasMade: Boolean(made.data?.length) || merged.some(isMade),
  };
}
