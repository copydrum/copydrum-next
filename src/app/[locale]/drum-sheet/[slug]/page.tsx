import { pickCover, pickPreview } from '@/lib/bookImages';
import { pickTranslation } from '@/lib/bookTranslations';
import { preorderSeoDescription } from '@/lib/preorder/description';
import { isDrumSolo } from '@/lib/preorder/schedule';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { cache } from 'react';
import SheetDetailClient from './SheetDetailClient';
import { LESSON_BOOK_CATEGORY_NAME } from '@/lib/lessonBooks';
import type { Metadata } from 'next';
import { languages } from '@/i18n/languages';
import { getServerDetailSeo } from '@/lib/seo/serverSeo';
import { getSiteCurrency, convertFromKrw } from '@/lib/currency';
import { GOOGLE_SHEET_MUSIC_CATEGORY, buildDigitalOfferMerchantExtras } from '@/lib/seo/productOfferSchema';
import { localeToPath, localeFromPathSegment } from '@/lib/seo/hreflang';
import { fetchRelatedSheets } from '@/lib/relatedSheets';
import { createPublicServerClient } from '@/lib/supabase/publicServer';

/** ISR: cache HTML at CDN; re-fetch from DB at most once per hour. */
export const revalidate = 3600;

// 헬퍼 함수
function isUUID(str: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

// Base URL for canonical and alternates
const BASE_URL = 'https://www.copydrum.com';

/**
 * Cached function to fetch drum sheet by slug or UUID.
 * Uses cookie-less client so the page can be statically cached (ISR).
 */
const getSheetBySlugOrId = cache(async (slugOrId: string) => {
  const supabase = createPublicServerClient();

  let query = supabase.from('drum_sheets').select('*, categories(name), sales_type, description').single();

  if (isUUID(slugOrId)) {
    query = query.eq('id', slugOrId);
  } else {
    query = query.eq('slug', slugOrId);
  }

  const { data, error } = await query;
  // PDF 주소는 화면(HTML)으로 내보내지 않는다
  const sheet = data ? { ...data, pdf_url: undefined, pdf_url_en: undefined, has_english_pdf: Boolean(data.pdf_url_en) } : null;

  return { sheet, error, isUUID: isUUID(slugOrId) };
});

/** 기본 카테고리가 '악보집'이어도 '드럼레슨'이 붙어 있으면 교재로 안내한다 */
const isTaggedLessonBook = cache(async (sheetId: string) => {
  const { data } = await createPublicServerClient()
    .from('drum_sheet_categories')
    .select('categories!inner(name)')
    .eq('sheet_id', sheetId)
    .eq('categories.name', LESSON_BOOK_CATEGORY_NAME)
    .limit(1);
  return (data?.length ?? 0) > 0;
});

const getReviewStats = cache(async (sheetId: string) => {
  try {
    const supabase = createPublicServerClient();
    const { data } = await supabase
      .from('drum_sheet_review_stats')
      .select('review_count, avg_rating')
      .eq('sheet_id', sheetId)
      .maybeSingle();
    return {
      reviewCount: Number(data?.review_count) || 0,
      avgRating: data?.avg_rating ? Number(data.avg_rating) : 0,
    };
  } catch {
    return { reviewCount: 0, avgRating: 0 };
  }
});

const BOOK_CATEGORY_NAMES = ['드럼레슨', '악보집'];

function bookDisplayTitle(
  sheet: {
    title: string;
    categories?: { name?: string } | null;
    title_translations?: Record<string, string> | null;
  },
  locale: string,
): string {
  return BOOK_CATEGORY_NAMES.includes(sheet.categories?.name ?? '')
    ? pickTranslation(sheet.title_translations, locale, sheet.title)
    : sheet.title;
}

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, locale: localePath } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const locale = localeFromPathSegment(localePath);

  // Use cached function to fetch sheet (shared with page component)
  const { sheet } = await getSheetBySlugOrId(decodedSlug);

  // Return 404 metadata if sheet not found
  if (!sheet) {
    return { title: 'Not Found' };
  }

  const sheetRow = sheet as {
    title: string;
    artist: string;
    categories?: { name?: string } | null;
    title_translations?: Record<string, string> | null;
    difficulty?: string;
    tempo?: number;
    page_count?: number;
  };
  // 교재·악보집은 그 언어 제목(없으면 영어)을 사용 (곡명은 원제 유지)
  const metaTitle = bookDisplayTitle(sheetRow, locale);

  // locale 별 번역된 SEO 문자열 생성 (seo.json 기반)
  const seoStrings = getServerDetailSeo(locale, {
    title: metaTitle,
    artist: sheetRow.artist,
    difficulty: sheetRow.difficulty,
    tempo: sheetRow.tempo,
    page_count: sheetRow.page_count,
    categories: sheetRow.categories?.name ? { name: sheetRow.categories.name } : null,
  });

  // Use canonical slug (not UUID)
  const canonicalSlug = sheet.slug || slug;

  // Build canonical URL for current locale
  const currentLocalePath = localeToPath[locale] || 'en';
  const canonical = `${BASE_URL}/${currentLocalePath}/drum-sheet/${canonicalSlug}`;

  // Build alternate language URLs (hreflang 키는 BCP-47 표준: zh-Hans/zh-Hant 등)
  const languageAlternates: Record<string, string> = {};
  // 선주문 곡은 아직 내용이 적어 한국어·영어만 검색에 올린다. PDF 가 올라오면(INSTANT) 모든 언어로 풀린다.
  const isPreorder = sheet.sales_type === 'PREORDER';
  const preorderHidden = isPreorder && locale !== 'ko' && locale !== 'en';
  languages.filter((lang) => !isPreorder || lang.code === 'ko' || lang.code === 'en').forEach((lang) => {
    const langPath = localeToPath[lang.code] || lang.code.toLowerCase();
    languageAlternates[lang.hreflang] = `${BASE_URL}/${langPath}/drum-sheet/${canonicalSlug}`;
  });
  // x-default → 영어
  languageAlternates['x-default'] = `${BASE_URL}/en/drum-sheet/${canonicalSlug}`;

  const ogImage = pickPreview(sheet, locale) || pickCover(sheet, locale);
  const seoDescription = isPreorder
    ? preorderSeoDescription(locale, metaTitle, sheetRow.artist, isDrumSolo(sheet))
    : seoStrings.description;

  return {
    title: { absolute: seoStrings.title },
    // 판매 중지(is_active=false) 악보는 페이지는 열어 두되 검색에서 뺀다. 다시 판매하면 자동으로 빠진다.
    ...(sheet.is_active === false || preorderHidden ? { robots: { index: false, follow: true } } : {}),
    description: seoDescription,
    keywords: seoStrings.keywords,
    alternates: {
      canonical,
      languages: languageAlternates,
    },
    openGraph: {
      title: seoStrings.title,
      description: seoDescription,
      url: canonical,
      siteName: 'COPYDRUM',
      type: 'website',
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: `${metaTitle} - ${sheetRow.artist} drum sheet music`,
            },
          ]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: seoStrings.title,
      description: seoDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function SheetDetailPage({ params }: PageProps) {
  const { slug, locale: localePath } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const locale = localeFromPathSegment(localePath);
  const localePathSegment = localeToPath[locale] || 'en';

  // Use cached function to fetch sheet (shared with generateMetadata)
  const { sheet, error, isUUID: isUUIDParam } = await getSheetBySlugOrId(decodedSlug);

  // 없는 slug: 옛 slug 기록표에 있으면 그 곡의 지금 주소로 영구 이동(308), 없으면 404.
  // (실제 곡을 먼저 찾고 없을 때만 표를 보므로 실제 곡이 항상 우선한다)
  if (error || !sheet) {
    if (!isUUIDParam) {
      const { data: moved } = await createPublicServerClient()
        .from('drum_sheet_slug_redirects')
        .select('drum_sheets(slug)')
        .eq('old_slug', decodedSlug)
        .maybeSingle();
      const target = (moved as { drum_sheets?: { slug?: string | null } | null } | null)?.drum_sheets?.slug;
      if (target && target !== decodedSlug) {
        permanentRedirect(`/${localePathSegment}/drum-sheet/${encodeURIComponent(target)}`);
      }
    }
    return notFound();
  }

  // UUID 기반 URL → slug 기반 URL 로 리다이렉트 (locale prefix 보존)
  if (isUUIDParam && sheet.slug) {
    redirect(`/${localePathSegment}/drum-sheet/${encodeURIComponent(sheet.slug)}`);
  }

  // ─── JSON-LD 구조화 데이터 (Product + BreadcrumbList) ───
  const canonicalSlug = sheet.slug || decodedSlug;
  const pageUrl = `${BASE_URL}/${localePathSegment}/drum-sheet/${canonicalSlug}`;
  const displayTitle = bookDisplayTitle(sheet, locale);
  const productImage = pickPreview(sheet, locale) || pickCover(sheet, locale) || undefined;
  const isPreorder = sheet.sales_type === 'PREORDER';
  const price = Math.max(0, Math.round(Number(sheet.price) || 0));

  // JSON-LD 가격은 해당 로케일의 실제 표시 통화/금액과 일치시켜야 한다 (KRW 하드코딩 금지)
  const offerCurrency = getSiteCurrency(undefined, locale);
  const offerPrice =
    offerCurrency === 'KRW'
      ? price
      : Number(convertFromKrw(price, offerCurrency, locale).toFixed(2));

  // 리뷰 통계 (있을 때만 aggregateRating 노출 → 리치 결과 자격)
  // 추천 악보도 서버에서 읽어 첫 HTML 에 곡 링크로 넣는다 (못 읽거나 비면 null → 브라우저에서 다시 읽음)
  const [reviewStats, relatedSheets] = await Promise.all([
    getReviewStats(sheet.id),
    fetchRelatedSheets(createPublicServerClient(), {
      currentSheetId: sheet.id,
      artist: sheet.artist,
      categoryId: sheet.category_id,
    }).then((rows) => (rows.length > 0 ? rows : null), () => null),
  ]);

  const refundPolicyUrl = `${BASE_URL}/${localePathSegment}/policy/refund`;
  const merchantOfferExtras = buildDigitalOfferMerchantExtras(
    offerCurrency,
    locale,
    refundPolicyUrl,
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: `${displayTitle} - ${sheet.artist} Drum Sheet Music`,
        ...(productImage ? { image: [productImage] } : {}),
        description: `Drum sheet music (PDF) for ${displayTitle} by ${sheet.artist}.`,
        category: [GOOGLE_SHEET_MUSIC_CATEGORY, sheet.categories?.name || 'Drum Sheet Music'],
        brand: { '@type': 'Brand', name: 'COPYDRUM' },
        ...(reviewStats.reviewCount > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: reviewStats.avgRating,
                reviewCount: reviewStats.reviewCount,
                bestRating: 5,
                worstRating: 1,
              },
            }
          : {}),
        offers: {
          '@type': 'Offer',
          url: pageUrl,
          priceCurrency: offerCurrency,
          price: offerPrice,
          itemCondition: 'https://schema.org/NewCondition',
          availability: isPreorder
            ? 'https://schema.org/PreOrder'
            : 'https://schema.org/InStock',
          seller: { '@type': 'Organization', name: 'COPYDRUM' },
          ...merchantOfferExtras,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'COPYDRUM',
            item: `${BASE_URL}/${localePathSegment}`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: sheet.categories?.name || 'Drum Sheet Music',
            item: `${BASE_URL}/${localePathSegment}/categories`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${displayTitle} - ${sheet.artist}`,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SheetDetailClient
        sheet={sheet}
        relatedSheets={relatedSheets}
        taggedLessonBook={sheet.categories?.name === '악보집' && (await isTaggedLessonBook(sheet.id))}
      />
    </>
  );
}
