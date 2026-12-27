import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense, cache } from 'react';
import FreeLessonDetailClient from '@/components/freeLessons/FreeLessonDetailClient';
import { createPublicServerClient } from '@/lib/supabase/publicServer';
import { BASE_URL, buildLanguageAlternates, canonicalFor, localeFromPathSegment, localeToPath } from '@/lib/seo/hreflang';
import {
  freeLessonCardColumns,
  freeLessonPublicColumns,
  lessonThumbnail,
  localizedLessonText,
  sortLessonsDefault,
  type FreeLessonCardData,
  type FreeLessonDetailData,
  type FreeLessonRelatedSheet,
} from '@/lib/freeLessons';
import { DRUM_LESSON_BOOKS_PUBLIC_ENABLED } from '@/config/featureFlags';
import { fetchLessonBooks, type LessonBookSummary } from '@/lib/lessonBooks';
import { freeLessonStrings } from '@/lib/freeLessonStrings';

export const revalidate = 60;

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

type LessonRow = Omit<FreeLessonDetailData, 'has_pdf'> & { has_pdf: string | null };

const getLesson = cache(async (slug: string, locale: string): Promise<FreeLessonDetailData | null> => {
  try {
    const supabase = createPublicServerClient();
    const { data, error } = await supabase
      .from('free_lessons')
      .select(freeLessonPublicColumns(locale))
      .eq('slug', slug)
      .eq('is_published', true)
      .lte('published_at', new Date().toISOString()) // 예약 공개: 공개 시각 전에는 숨김
      .maybeSingle();
    if (error || !data) return null;
    const row = data as unknown as LessonRow;
    return { ...row, has_pdf: Boolean(row.has_pdf) };
  } catch {
    return null;
  }
});

async function getRelatedLessons(lesson: FreeLessonDetailData, locale: string): Promise<FreeLessonCardData[]> {
  try {
    const supabase = createPublicServerClient();
    const { data } = await supabase
      .from('free_lessons')
      .select(freeLessonCardColumns(locale))
      .eq('is_published', true)
      .lte('published_at', new Date().toISOString()) // 예약 공개: 공개 시각 전에는 숨김
      .neq('id', lesson.id)
      .limit(200);
    const others = sortLessonsDefault((data ?? []) as unknown as FreeLessonCardData[]);
    const sameCategory = others.filter((item) => item.category === lesson.category);
    const rest = others.filter((item) => item.category !== lesson.category);
    return [...sameCategory, ...rest].slice(0, 4);
  } catch {
    return [];
  }
}

async function getRelatedSheets(ids: string[] | null): Promise<FreeLessonRelatedSheet[]> {
  if (!ids || ids.length === 0) return [];
  try {
    const supabase = createPublicServerClient();
    const { data } = await supabase
      .from('drum_sheets')
      .select('id, title, artist, slug, thumbnail_url, thumbnail_url_en, price')
      .in('id', ids)
      .eq('is_active', true);
    const rows = (data ?? []) as FreeLessonRelatedSheet[];
    return ids.map((id) => rows.find((row) => row.id === id)).filter((row): row is FreeLessonRelatedSheet => Boolean(row));
  } catch {
    return [];
  }
}

// 레슨을 보는 사람에게 권할 교재: 가격이 낮은 4권 (같은 가격이면 많이 팔린 순서)
async function getLessonBooks(): Promise<LessonBookSummary[]> {
  if (!DRUM_LESSON_BOOKS_PUBLIC_ENABLED) return [];
  try {
    const books = await fetchLessonBooks(createPublicServerClient());
    return books.sort((a, b) => (a.price ?? 0) - (b.price ?? 0)).slice(0, 4);
  } catch {
    return [];
  }
}

function stripHtml(html: string | null | undefined): string {
  return (html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: localePath, slug } = await params;
  const locale = localeFromPathSegment(localePath);
  const lesson = await getLesson(decodeURIComponent(slug), locale);
  if (!lesson) return { title: 'Not Found' };

  const strings = freeLessonStrings(locale);
  const title = localizedLessonText(lesson.title, lesson.title_en, locale, lesson.title_tr);
  const pageTitle = `${title} | ${strings.hero.title} - COPYDRUM`;
  const description =
    localizedLessonText(lesson.summary, lesson.summary_en, locale, lesson.summary_tr) ||
    stripHtml(localizedLessonText(lesson.description, lesson.description_en, locale, lesson.description_tr)).slice(0, 150) ||
    strings.seo.description;
  const relativePath = `/free-lessons/${lesson.slug}`;
  const canonical = canonicalFor(locale, relativePath);
  const image = lessonThumbnail(lesson);

  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical, languages: buildLanguageAlternates(relativePath) },
    openGraph: {
      title: pageTitle,
      description,
      url: canonical,
      siteName: 'COPYDRUM',
      type: 'video.other',
      images: [{ url: image, width: 1280, height: 720, alt: title }],
    },
    twitter: { card: 'summary_large_image', title: pageTitle, description, images: [image] },
  };
}

export default async function FreeLessonDetailPage({ params }: PageProps) {
  const { locale: localePath, slug } = await params;
  const locale = localeFromPathSegment(localePath);
  const lesson = await getLesson(decodeURIComponent(slug), locale);
  if (!lesson) notFound();

  const [relatedLessons, relatedSheets, lessonBooks] = await Promise.all([
    getRelatedLessons(lesson, locale),
    getRelatedSheets(lesson.related_sheet_ids),
    getLessonBooks(),
  ]);

  const strings = freeLessonStrings(locale);
  const pathSegment = localeToPath[locale] || 'en';
  const title = localizedLessonText(lesson.title, lesson.title_en, locale, lesson.title_tr);
  const pageUrl = `${BASE_URL}/${pathSegment}/free-lessons/${encodeURIComponent(lesson.slug)}`;
  const description =
    localizedLessonText(lesson.summary, lesson.summary_en, locale, lesson.summary_tr) ||
    stripHtml(localizedLessonText(lesson.description, lesson.description_en, locale, lesson.description_tr)).slice(0, 300) ||
    strings.seo.description;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoObject',
        name: title,
        description,
        thumbnailUrl: [lessonThumbnail(lesson)],
        uploadDate: lesson.published_at || lesson.created_at,
        embedUrl: `https://www.youtube.com/embed/${lesson.youtube_video_id}`,
        contentUrl: `https://www.youtube.com/watch?v=${lesson.youtube_video_id}`,
        publisher: { '@type': 'Organization', name: 'COPYDRUM', url: BASE_URL },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'COPYDRUM', item: `${BASE_URL}/${pathSegment}` },
          { '@type': 'ListItem', position: 2, name: strings.hero.title, item: `${BASE_URL}/${pathSegment}/free-lessons` },
          { '@type': 'ListItem', position: 3, name: title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Suspense fallback={null}>
        <FreeLessonDetailClient
          lesson={lesson}
          relatedLessons={relatedLessons}
          relatedSheets={relatedSheets}
          lessonBooks={lessonBooks}
        />
      </Suspense>
    </>
  );
}
