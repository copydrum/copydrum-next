'use client';

import { pickCover, pickPreview } from '@/lib/bookImages';
import { pickTranslation } from '@/lib/bookTranslations';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { createClient } from '@/lib/supabase/client';
import { generateDefaultThumbnail } from '@/lib/defaultThumbnail';
import StarRating from '@/components/reviews/StarRating';
import SalePrice from '@/components/event-sale/SalePrice';
import { useEventSales } from '@/hooks/useEventSales';
import { fetchRelatedSheets, type RelatedSheet } from '@/lib/relatedSheets';
import { fetchReviewStatsMap, type ReviewStatsMap } from '@/lib/reviews/reviewStats';

interface RelatedSheetsProps {
  currentSheetId: string;
  artist: string;
  categoryId?: string | null;
  /** 서버에서 미리 읽은 추천 악보. 있으면 첫 HTML 에 링크가 들어간다. */
  initialSheets?: RelatedSheet[] | null;
}

export default function RelatedSheets({
  currentSheetId,
  artist,
  categoryId,
  initialSheets = null,
}: RelatedSheetsProps) {
  const { t, i18n } = useTranslation();
  const pathname = usePathname();
  const [sheets, setSheets] = useState<RelatedSheet[]>(initialSheets ?? []);
  const [reviewStats, setReviewStats] = useState<ReviewStatsMap>({});
  const [loading, setLoading] = useState(!initialSheets);
  const eventSales = useEventSales();

  // 현재 URL 의 첫 세그먼트(= locale path)를 그대로 사용해 리다이렉트 hop 을 방지
  const localePrefix = (pathname?.split('/').filter(Boolean)[0]) || 'en';

  useEffect(() => {
    let active = true;

    const load = async () => {
      const finalSheets =
        initialSheets ??
        (await fetchRelatedSheets(createClient(), { currentSheetId, artist, categoryId }));

      if (active) {
        setSheets(finalSheets);
        setLoading(false);
      }

      const stats = await fetchReviewStatsMap(finalSheets.map((s) => s.id));
      if (active) setReviewStats(stats);
    };

    load().catch(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [currentSheetId, artist, categoryId, initialSheets]);

  if (loading || sheets.length === 0) {
    return null;
  }

  const sectionTitle =
    t('sheetDetail.relatedTitle');

  const displayTitle = (s: RelatedSheet) =>
    pickTranslation(s.title_translations, i18n.language, s.title);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-gray-100">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
        {sectionTitle}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {sheets.map((s) => (
          <Link
            key={s.id}
            href={`/${localePrefix}/drum-sheet/${s.slug}`}
            className="group block rounded-xl overflow-hidden border border-gray-100 bg-white hover:shadow-lg transition-shadow"
          >
            <div className="aspect-square bg-gray-50 overflow-hidden">
              <img
                src={
                  pickCover(s, i18n.language) ||
                  pickPreview(s, i18n.language) ||
                  generateDefaultThumbnail(400, 400)
                }
                alt={`${displayTitle(s)} - ${s.artist}`}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="p-3">
              <p className="text-sm font-semibold text-gray-900 truncate">
                {displayTitle(s)}
              </p>
              <p className="text-xs text-gray-500 truncate">{s.artist}</p>
              <StarRating
                rating={reviewStats[s.id]?.avgRating ?? 0}
                count={reviewStats[s.id]?.reviewCount ?? 0}
                className="mt-1"
              />
              <p className="text-sm font-bold text-blue-600 mt-1">
                {(s.price ?? 0) === 0 ? (
                  t('freeSheets.price.free')
                ) : (
                  <SalePrice
                    price={s.price ?? 0}
                    event={eventSales.getActiveEvent(s.id)}
                    size="sm"
                    regularClassName="text-blue-600 font-bold"
                  />
                )}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
