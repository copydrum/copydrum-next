import type { SupabaseClient } from '@supabase/supabase-js';

export interface RelatedSheet {
  id: string;
  slug: string | null;
  title: string;
  title_translations?: Record<string, string> | null;
  artist: string;
  price: number | null;
  thumbnail_url: string | null;
  preview_image_url: string | null;
  thumbnail_url_en?: string | null;
  preview_image_url_en?: string | null;
}

const MAX_ITEMS = 8;
const SELECT = 'id, slug, title, title_translations, artist, price, thumbnail_url, preview_image_url, thumbnail_url_en, preview_image_url_en';

/** 곡 상세의 추천 악보: 같은 아티스트 먼저, 부족하면 같은 카테고리로 채운다. (서버·브라우저 공용) */
export async function fetchRelatedSheets(
  supabase: SupabaseClient<any, any, any>,
  { currentSheetId, artist, categoryId }: { currentSheetId: string; artist?: string | null; categoryId?: string | null },
): Promise<RelatedSheet[]> {
  const collected = new Map<string, RelatedSheet>();

  const query = (column: 'artist' | 'category_id', value: string, limit: number) =>
    supabase
      .from('drum_sheets')
      .select(SELECT)
      .eq('is_active', true)
      .eq(column, value)
      .or('sales_type.is.null,sales_type.neq.PREORDER')
      .neq('id', currentSheetId)
      .not('slug', 'is', null)
      .order('view_count_total', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(limit);

  if (artist) {
    const { data } = await query('artist', artist, MAX_ITEMS);
    for (const row of (data as RelatedSheet[] | null) || []) {
      if (row.slug) collected.set(row.id, row);
    }
  }
  if (collected.size < MAX_ITEMS && categoryId) {
    const { data } = await query('category_id', categoryId, MAX_ITEMS * 2);
    for (const row of (data as RelatedSheet[] | null) || []) {
      if (collected.size >= MAX_ITEMS) break;
      if (row.slug && !collected.has(row.id)) collected.set(row.id, row);
    }
  }
  return Array.from(collected.values()).slice(0, MAX_ITEMS);
}
