'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useEnglishCovers } from '@/hooks/useEnglishCovers';
import { supabase } from '../../lib/supabase';

export interface SheetSuggestion {
  id: string;
  title: string;
  artist: string | null;
  slug: string;
  thumbnail_url: string | null;
  youtube_url: string | null;
  fuzzy: boolean;
}

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 250;

/**
 * 검색창에 입력하는 동안 곡을 추천한다 (DB 함수 search_sheet_suggestions).
 * 곡명·가수에 입력한 말이 들어 있는 곡 먼저, 모자라면 오타를 허용한 비슷한 곡.
 */
export function useSearchSuggestions(query: string, enabled: boolean, limit = 8) {
  const [suggestions, setSuggestions] = useState<SheetSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);
  const cacheRef = useRef(new Map<string, SheetSuggestion[]>());

  useEffect(() => {
    const trimmed = query.trim();
    if (!enabled || trimmed.length < MIN_QUERY_LENGTH) {
      requestIdRef.current += 1;
      setSuggestions([]);
      setLoading(false);
      return undefined;
    }

    const cached = cacheRef.current.get(trimmed.toLowerCase());
    if (cached) {
      requestIdRef.current += 1;
      setSuggestions(cached);
      setLoading(false);
      return undefined;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc('search_sheet_suggestions', {
          q: trimmed,
          max_results: limit,
        });
        if (requestId !== requestIdRef.current) return;
        const rows = !error && Array.isArray(data) ? (data as SheetSuggestion[]) : [];
        cacheRef.current.set(trimmed.toLowerCase(), rows);
        setSuggestions(rows);
      } catch {
        if (requestId === requestIdRef.current) setSuggestions([]);
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, enabled, limit]);

  return { suggestions, loading };
}

const extractYouTubeId = (url: string | null): string | null => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
};

export const suggestionThumbnail = (item: SheetSuggestion): string | null => {
  if (item.thumbnail_url) {
    if (/(ytimg\.com|img\.youtube\.com)\/vi/.test(item.thumbnail_url)) {
      return item.thumbnail_url.replace(/\/(maxresdefault|sddefault)\.(jpg|webp)/, '/hqdefault.jpg').replace('/vi_webp/', '/vi/');
    }
    return item.thumbnail_url;
  }
  const videoId = extractYouTubeId(item.youtube_url);
  return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
};

interface SuggestionListProps {
  items: SheetSuggestion[];
  activeIndex: number;
  onSelect: (item: SheetSuggestion) => void;
  onHover?: (index: number) => void;
  listId?: string;
  className?: string;
  style?: CSSProperties;
}

export function SuggestionList({ items, activeIndex, onSelect, onHover, listId, className, style }: SuggestionListProps) {
  const { i18n } = useTranslation();
  const englishCovers = useEnglishCovers(i18n.language, items.length > 0);
  return (
    <ul id={listId} role="listbox" className={className} style={style}>
      {items.map((item, index) => {
        const thumb = englishCovers[item.id] || suggestionThumbnail(item);
        const active = index === activeIndex;
        return (
          <li key={item.id} role="option" aria-selected={active}>
            <button
              type="button"
              // 입력창 blur 보다 먼저 선택되도록 mousedown 에서 처리
              onMouseDown={(event) => {
                event.preventDefault();
                onSelect(item);
              }}
              onMouseEnter={() => onHover?.(index)}
              className={`flex w-full items-center gap-3 px-4 py-2 text-left ${active ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
            >
              {thumb ? (
                <img src={thumb} alt="" loading="lazy" className="h-9 w-9 flex-shrink-0 rounded-md bg-gray-100 object-cover" />
              ) : (
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
                  <i className="ri-music-2-line" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-gray-900">{item.title}</span>
                {item.artist ? <span className="block truncate text-xs text-gray-500">{item.artist}</span> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
