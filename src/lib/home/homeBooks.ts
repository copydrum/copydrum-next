import type { SupabaseClient } from '@supabase/supabase-js';
import { pickCover } from '@/lib/bookImages';
import { pickTranslation, type Translations } from '@/lib/bookTranslations';
import { LESSON_BOOK_CATEGORY_NAME } from '@/lib/lessonBooks';
import { SHEET_BOOK_GENRE_NAMES, SHEET_BOOK_MAIN_CATEGORY_NAME, isSoldAsLessonBook } from '@/lib/sheetBookCategories';

export interface HomeBook {
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  price: number;
  pageCount: number | null;
  genres: string[];
  /** 영어판 PDF 가 따로 있는 책 */
  hasEnglish: boolean;
}

export interface HomeBooks {
  hero: HomeBook[];
  lessonBooks: HomeBook[];
  /** 앞에서부터 보여 줄 순서. 장르 단추를 누르면 이 안에서 고른다 */
  sheetBooks: HomeBook[];
}

export interface HomeBookRow {
  id: string;
  slug: string;
  title: string;
  title_translations: Translations;
  thumbnail_url: string | null;
  thumbnail_url_en: string | null;
  price: number | null;
  page_count: number | null;
  genres: string[];
  hasEnglish: boolean;
}

/** 첫 화면 책 목록 캐시 이름. 책을 저장하면 이 이름으로 비운다 */
export const HOME_BOOKS_CACHE_TAG = 'home-books';

/** 한 줄에 5권씩 두 줄 */
export const HOME_LESSON_BOOK_COUNT = 10;
export const HOME_SHEET_BOOK_COUNT = 10;

const SOLO_1 = 'df2049a3-ae20-4e9e-844b-7daebf270541';
const SOLO_2 = 'b823d746-ff22-49c4-a9ff-a5d56841d714';
const AUDITION_1 = 'cec1735b-cbfd-496d-aae7-b192a76ebe41';
const AUDITION_2 = 'aef0cd8c-dfac-4305-869f-5a8d5ce25ed0';
const AUDITION_3 = 'de7ee9f2-6105-4694-b675-862b4f0baa7f';
const COMBINATION_1 = '4a402c5a-c029-4db9-a549-5148c8a3a01c';
const COMBINATION_2 = 'fd19593c-5811-4e23-bb6d-4d4a40e8c5f2';
const RUDIMENTS = '14bb7715-270f-4a7b-a762-94ca146c8f57';
const GREEN_DAY = '4d9c795f-e41a-455a-9cec-4c1a77b537ce';
const COLDPLAY = '6091d39b-02de-4632-97d4-cbcc420e6008';
const BRUNO_MARS = '71ed4d3e-8b89-41a0-9cab-7a32eb2a516c';
const MICHAEL_JACKSON = 'aff31683-c345-4f4e-874c-862922b78386';
const JAZZ_1 = '1c07b56f-6e3e-4e2c-b04c-68d6aa1469c8';
const DAVE_GRUSIN = '8cc766e4-70ee-401b-9a71-a1cea4d65bcd';
const LATEST_KPOP_1 = '557390d6-738c-4d21-971a-7f9fb7811445';
const KPOP_7080_1 = '1aff1d1d-d931-4810-8861-8a881e295398';
const QUEEN = '86949c5e-6e76-4833-a245-92fd3eef2681';
const JAZZ_2 = 'd19e62ec-ed2c-49e7-afec-fea4bd368908';
const MASK_SINGER_1 = 'b983d2eb-0b8a-4bcb-908f-9a87229d390c';
const TROT_1 = '98d6594a-0e1b-42b1-923d-1d10f3e0eb5d';
const KPOP_2018 = '51c2be54-1aa4-4822-87d3-5d29d4f21ba2';

/** 앞에 세울 책. 목록에 없는 책은 뒤에 많이 팔린 순서로 붙고, 판매를 멈춘 책은 저절로 빠진다. hero 는 가운데가 크게 보인다 */
const PICKS = {
  korean: {
    hero: [AUDITION_1, SOLO_1, RUDIMENTS],
    lesson: [SOLO_1, SOLO_2, AUDITION_1, COMBINATION_1, RUDIMENTS, AUDITION_2, AUDITION_3, COMBINATION_2],
    sheet: [
      QUEEN,
      GREEN_DAY,
      COLDPLAY,
      LATEST_KPOP_1,
      JAZZ_1,
      MASK_SINGER_1,
      MICHAEL_JACKSON,
      KPOP_7080_1,
      BRUNO_MARS,
      TROT_1,
    ],
  },
  // 외국어 사이트: 표지가 영어인 책을 앞에 둔다
  global: {
    hero: [COMBINATION_1, RUDIMENTS, GREEN_DAY],
    lesson: [RUDIMENTS, COMBINATION_1, COMBINATION_2, SOLO_1, SOLO_2, AUDITION_1, AUDITION_2, AUDITION_3],
    sheet: [
      QUEEN,
      GREEN_DAY,
      COLDPLAY,
      BRUNO_MARS,
      MICHAEL_JACKSON,
      JAZZ_1,
      JAZZ_2,
      DAVE_GRUSIN,
      LATEST_KPOP_1,
      KPOP_2018,
    ],
  },
};

const ROW_COLUMNS =
  'id, slug, title, title_translations, thumbnail_url, thumbnail_url_en, price, page_count, category_id, drum_sheet_categories ( category_id )';

/** 판매 중인 교재·악보집을 많이 팔린 순서로 읽는다 */
export async function fetchHomeBookRows(client: SupabaseClient): Promise<HomeBookRow[]> {
  const { data: categories, error: categoryError } = await client
    .from('categories')
    .select('id, name')
    .in('name', [SHEET_BOOK_MAIN_CATEGORY_NAME, ...SHEET_BOOK_GENRE_NAMES]);
  if (categoryError) throw categoryError;

  const nameById = new Map<string, string>((categories ?? []).map((c) => [c.id, c.name]));
  const bookCategoryIds = (categories ?? [])
    .filter((c) => c.name === SHEET_BOOK_MAIN_CATEGORY_NAME || c.name === LESSON_BOOK_CATEGORY_NAME)
    .map((c) => c.id);

  const [books, english] = await Promise.all([
    client
      .from('drum_sheets')
      .select(ROW_COLUMNS)
      .in('category_id', bookCategoryIds)
      .eq('is_active', true)
      .order('sales_count', { ascending: false })
      .order('created_at', { ascending: false }),
    // 파일 경로는 내보내지 않고 영어판이 있는지만 본다
    client.from('drum_sheets').select('id').not('pdf_url_en', 'is', null),
  ]);
  if (books.error) throw books.error;
  if (english.error) throw english.error;

  const englishIds = new Set((english.data ?? []).map((row) => row.id));
  return (books.data ?? []).map(({ category_id, drum_sheet_categories, ...row }: any) => {
    const names = [category_id, ...(drum_sheet_categories ?? []).map((c: any) => c.category_id)]
      .map((id) => nameById.get(id))
      .filter((name): name is string => Boolean(name) && name !== SHEET_BOOK_MAIN_CATEGORY_NAME);
    return { ...row, genres: [...new Set(names)], hasEnglish: englishIds.has(row.id) };
  });
}

const byPicks = (picks: string[]) => (a: HomeBookRow, b: HomeBookRow) => {
  const rank = (id: string) => (picks.includes(id) ? picks.indexOf(id) : picks.length);
  return rank(a.id) - rank(b.id);
};

/** 그 언어 첫 화면에 보일 책을 고르고 제목·표지를 그 언어로 맞춘다 */
export function selectHomeBooks(rows: HomeBookRow[], locale: string): HomeBooks {
  const isKorean = locale === 'ko';
  const picks = isKorean ? PICKS.korean : PICKS.global;
  const toBook = (row: HomeBookRow): HomeBook => ({
    id: row.id,
    slug: row.slug,
    title: pickTranslation(row.title_translations, locale, row.title),
    cover: pickCover(row, locale),
    price: Math.max(0, row.price ?? 0),
    pageCount: row.page_count,
    genres: row.genres,
    hasEnglish: row.hasEnglish,
  });

  const lesson = rows.filter((row) => isSoldAsLessonBook(row.genres)).sort(byPicks(picks.lesson));
  // 외국어 사이트에서는 영어판이 나온 책이 저절로 맨 앞으로 온다
  if (!isKorean) lesson.sort((a, b) => Number(b.hasEnglish) - Number(a.hasEnglish));

  const sheet = rows.filter((row) => !isSoldAsLessonBook(row.genres)).sort(byPicks(picks.sheet));
  const shown = new Set(sheet.slice(0, HOME_SHEET_BOOK_COUNT));
  for (const genre of SHEET_BOOK_GENRE_NAMES) {
    sheet
      .filter((row) => row.genres.includes(genre))
      .slice(0, HOME_SHEET_BOOK_COUNT)
      .forEach((row) => shown.add(row));
  }

  return {
    hero: picks.hero.flatMap((id) => rows.filter((row) => row.id === id)).map(toBook),
    lessonBooks: lesson.slice(0, HOME_LESSON_BOOK_COUNT).map(toBook),
    sheetBooks: sheet.filter((row) => shown.has(row)).map(toBook),
  };
}
