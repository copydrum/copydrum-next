import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type CoverMap = Record<string, string>;
const EMPTY: CoverMap = {};
let request: Promise<CoverMap> | null = null;

// 영어판 표지가 있는 책은 몇 권뿐이라 한 번만 모두 읽어 둔다. 실패하면 다음에 다시 읽는다
const loadCovers = () => {
  request ??= (async () => {
    const { data, error } = await supabase
      .from('drum_sheets')
      .select('id, thumbnail_url_en')
      .not('thumbnail_url_en', 'is', null);
    if (error) {
      request = null;
      return EMPTY;
    }
    return Object.fromEntries((data ?? []).map((row: any) => [row.id, row.thumbnail_url_en]));
  })();
  return request;
};

/** DB 함수·뷰에서 온 목록(검색 추천, 특가)처럼 영어판 표지 칸이 없는 곳에서 쓴다. { 상품 id: 영어판 표지 } */
export function useEnglishCovers(language: string, enabled = true): CoverMap {
  const [covers, setCovers] = useState<CoverMap>(EMPTY);
  const needed = enabled && !language.startsWith('ko');

  useEffect(() => {
    if (!needed) return undefined;
    let active = true;
    void loadCovers().then((map) => {
      if (active) setCovers(map);
    });
    return () => {
      active = false;
    };
  }, [needed]);

  return needed ? covers : EMPTY;
}
