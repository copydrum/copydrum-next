import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
  COLLECTIONS_PUBLIC_ENABLED,
  DRUM_LESSON_BOOKS_PUBLIC_ENABLED,
  FREE_LESSONS_PUBLIC_ENABLED,
  SHEET_BOOKS_PUBLIC_ENABLED,
} from '@/config/featureFlags';

/**
 * 언어별 Sitemap - /sitemap/{lang}.xml
 * 각 언어에 해당하는 모든 URL을 포함합니다.
 * 
 * next.config.ts의 beforeFiles rewrite로 /sitemap/:path* → /api/sitemap/:path* 매핑됨
 */

// URL path → 유효한 언어 코드 매핑 (검증용)
const VALID_LANGS: Record<string, boolean> = {
  en: true, ko: true, ja: true,
  'zh-cn': true, 'zh-tw': true,
  de: true, fr: true, es: true,
  vi: true, th: true, hi: true,
  id: true, pt: true, ru: true,
  it: true, tr: true, uk: true,
};

const BASE_DOMAIN = 'https://www.copydrum.com';

// hreflang alternate 생성을 위한 locale(URL path) ↔ hreflang(BCP-47) 매핑
const ALT_LOCALES: { path: string; hreflang: string }[] = [
  { path: 'en', hreflang: 'en' },
  { path: 'ko', hreflang: 'ko' },
  { path: 'ja', hreflang: 'ja' },
  { path: 'zh-cn', hreflang: 'zh-Hans' },
  { path: 'zh-tw', hreflang: 'zh-Hant' },
  { path: 'de', hreflang: 'de' },
  { path: 'fr', hreflang: 'fr' },
  { path: 'es', hreflang: 'es' },
  { path: 'vi', hreflang: 'vi' },
  { path: 'th', hreflang: 'th' },
  { path: 'hi', hreflang: 'hi' },
  { path: 'id', hreflang: 'id' },
  { path: 'pt', hreflang: 'pt' },
  { path: 'ru', hreflang: 'ru' },
  { path: 'it', hreflang: 'it' },
  { path: 'tr', hreflang: 'tr' },
  { path: 'uk', hreflang: 'uk' },
];

// 정적 페이지 목록
const STATIC_PAGES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/categories', priority: '0.9', changefreq: 'daily' },
  { path: '/event-sale', priority: '0.7', changefreq: 'daily' },
  { path: '/collections', priority: '0.9', changefreq: 'weekly' },
  { path: '/free-lessons', priority: '0.8', changefreq: 'weekly' },
  { path: '/free-sheets', priority: '0.7', changefreq: 'weekly' },
  { path: '/sheet-books', priority: '0.8', changefreq: 'weekly' },
  { path: '/guide', priority: '0.6', changefreq: 'monthly' },
  { path: '/policy/refund', priority: '0.5', changefreq: 'monthly' },
  { path: '/company/about', priority: '0.5', changefreq: 'monthly' },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * 주어진 상대 경로(예: '/drum-sheet/foo')에 대해 모든 언어 버전의
 * <xhtml:link rel="alternate" hreflang="..."> 블록을 생성한다.
 * relativePath 는 '/' 로 시작하거나 빈 문자열(홈)이어야 한다.
 */
function buildAlternatesXml(relativePath: string): string {
  let block = '';
  for (const { path, hreflang } of ALT_LOCALES) {
    const href = `${BASE_DOMAIN}/${path}${relativePath}`;
    block += `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(href)}" />\n`;
  }
  // x-default → 영어
  block += `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${BASE_DOMAIN}/en${relativePath}`)}" />\n`;
  return block;
}

function formatDate(dateString: string | null): string {
  if (!dateString) return new Date().toISOString().split('T')[0];
  try {
    return new Date(dateString).toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseKey);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ lang: string }> }
) {
  const { lang: rawLang } = await params;

  // .xml 확장자 제거 (rewrite에서 넘어올 수 있음)
  const lang = rawLang.toLowerCase().replace(/\.xml$/i, '');

  // 유효한 언어인지 검증
  if (!VALID_LANGS[lang]) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const baseUrl = `${BASE_DOMAIN}/${lang}`;
  const supabase = getSupabaseClient();

  let urls = '';

  // ─── 1. 정적 페이지 ───
  for (const page of STATIC_PAGES) {
    if (!COLLECTIONS_PUBLIC_ENABLED && page.path === '/collections') continue;
    if (!SHEET_BOOKS_PUBLIC_ENABLED && page.path === '/sheet-books') continue;
    if (!DRUM_LESSON_BOOKS_PUBLIC_ENABLED && page.path === '/free-sheets') continue;
    if (!FREE_LESSONS_PUBLIC_ENABLED && page.path === '/free-lessons') continue;
    const loc = page.path === '/'
      ? `${baseUrl}/`
      : `${baseUrl}${page.path}`;
    const relativePath = page.path === '/' ? '/' : page.path;
    urls += `  <url>\n`;
    urls += `    <loc>${escapeXml(loc)}</loc>\n`;
    urls += buildAlternatesXml(relativePath);
    urls += `    <changefreq>${page.changefreq}</changefreq>\n`;
    urls += `    <priority>${page.priority}</priority>\n`;
    urls += `  </url>\n`;
  }

  if (supabase) {
    // ─── 2. 드럼 악보 (Drum Sheets) ───
    const BATCH_SIZE = 1000;
    let offset = 0;
    let hasMore = true;

    while (hasMore) {
      const { data: sheets, error } = await supabase
        .from('drum_sheets')
        .select('slug, updated_at')
        .eq('is_active', true)
        .not('slug', 'is', null)
        .order('created_at', { ascending: true })
        .range(offset, offset + BATCH_SIZE - 1);

      if (error || !sheets || sheets.length === 0) {
        hasMore = false;
        break;
      }

      for (const sheet of sheets) {
        urls += `  <url>\n`;
        urls += `    <loc>${escapeXml(baseUrl)}/drum-sheet/${escapeXml(sheet.slug)}</loc>\n`;
        urls += buildAlternatesXml(`/drum-sheet/${sheet.slug}`);
        urls += `    <lastmod>${formatDate(sheet.updated_at)}</lastmod>\n`;
        urls += `    <changefreq>daily</changefreq>\n`;
        urls += `    <priority>0.8</priority>\n`;
        urls += `  </url>\n`;
      }

      offset += sheets.length;
      hasMore = sheets.length === BATCH_SIZE;
    }

    // ─── 2-1. 무료 드럼 레슨 ───
    if (FREE_LESSONS_PUBLIC_ENABLED) {
      const { data: lessons } = await supabase
        .from('free_lessons')
        .select('slug, updated_at')
        .eq('is_published', true)
        .lte('published_at', new Date().toISOString()) // 예약 공개: 공개 시각 전에는 숨김
        .limit(1000);

      for (const lesson of lessons || []) {
        const relativePath = `/free-lessons/${encodeURIComponent(lesson.slug)}`;
        urls += `  <url>\n`;
        urls += `    <loc>${escapeXml(`${baseUrl}${relativePath}`)}</loc>\n`;
        urls += buildAlternatesXml(relativePath);
        urls += `    <lastmod>${formatDate(lesson.updated_at)}</lastmod>\n`;
        urls += `    <changefreq>weekly</changefreq>\n`;
        urls += `    <priority>0.7</priority>\n`;
        urls += `  </url>\n`;
      }
    }

    // ─── 3. 카테고리 (Categories) ───
    const { data: categories } = await supabase
      .from('categories')
      .select('slug')
      .not('slug', 'is', null);

    for (const cat of categories || []) {
      urls += `  <url>\n`;
      urls += `    <loc>${escapeXml(baseUrl)}/categories?category=${escapeXml(cat.slug)}</loc>\n`;
      urls += `    <changefreq>daily</changefreq>\n`;
      urls += `    <priority>0.7</priority>\n`;
      urls += `  </url>\n`;
    }

    // ─── 4. 컬렉션 (Collections) ───
    if (COLLECTIONS_PUBLIC_ENABLED) {
    offset = 0;
    hasMore = true;

    while (hasMore) {
      const { data: collections, error } = await supabase
        .from('collections')
        .select('slug, updated_at')
        .eq('is_active', true)
        .not('slug', 'is', null)
        .order('created_at', { ascending: true })
        .range(offset, offset + BATCH_SIZE - 1);

      if (error || !collections || collections.length === 0) {
        hasMore = false;
        break;
      }

      for (const col of collections) {
        urls += `  <url>\n`;
        urls += `    <loc>${escapeXml(baseUrl)}/collections/${escapeXml(col.slug)}</loc>\n`;
        urls += buildAlternatesXml(`/collections/${col.slug}`);
        urls += `    <lastmod>${formatDate(col.updated_at)}</lastmod>\n`;
        urls += `    <changefreq>weekly</changefreq>\n`;
        urls += `    <priority>0.7</priority>\n`;
        urls += `  </url>\n`;
      }

      offset += collections.length;
      hasMore = collections.length === BATCH_SIZE;
    }
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
