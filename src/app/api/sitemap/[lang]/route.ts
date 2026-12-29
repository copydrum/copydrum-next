import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import {
  COLLECTIONS_PUBLIC_ENABLED,
  DRUM_LESSON_BOOKS_PUBLIC_ENABLED,
  FREE_LESSONS_PUBLIC_ENABLED,
  SHEET_BOOKS_PUBLIC_ENABLED,
} from '@/config/featureFlags';
import { PREORDER_SITEMAP_LANGS, PREORDER_SITEMAP_SIZE } from '@/lib/seo/preorderSitemap';

/**
 * 언어별 Sitemap - /sitemap/{lang}.xml
 * 각 언어에 해당하는 모든 URL을 포함합니다.
 * 구매 후 제작(PREORDER) 악보는 /sitemap/{ko|en}-preorder-{번호}.xml 에 나눠 담습니다.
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
// hreflang 은 각 페이지 HTML <head> 에 있으므로 사이트맵에는 넣지 않는다 (파일 크기 약 1/10).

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
  const name = rawLang.toLowerCase().replace(/\.xml$/i, '');
  const preorderMatch = name.match(/^([a-z-]+)-preorder-([1-9]\d{0,2})$/);
  const lang = preorderMatch ? preorderMatch[1] : name;
  const preorderPart = preorderMatch ? Number(preorderMatch[2]) : 0;

  // 유효한 언어인지 검증
  if (!VALID_LANGS[lang] || (preorderPart > 0 && !PREORDER_SITEMAP_LANGS.includes(lang))) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const baseUrl = `${BASE_DOMAIN}/${lang}`;
  const supabase = getSupabaseClient();

  let urls = '';

  // ─── 1. 정적 페이지 ───
  for (const page of preorderPart > 0 ? [] : STATIC_PAGES) {
    if (!COLLECTIONS_PUBLIC_ENABLED && page.path === '/collections') continue;
    if (!SHEET_BOOKS_PUBLIC_ENABLED && page.path === '/sheet-books') continue;
    if (!DRUM_LESSON_BOOKS_PUBLIC_ENABLED && page.path === '/free-sheets') continue;
    if (!FREE_LESSONS_PUBLIC_ENABLED && page.path === '/free-lessons') continue;
    // 홈은 끝에 / 없이 (/en/ 은 /en 으로 넘겨지므로)
    const loc = page.path === '/'
      ? baseUrl
      : `${baseUrl}${page.path}`;
    urls += `  <url>\n`;
    urls += `    <loc>${escapeXml(loc)}</loc>\n`;
    urls += `    <changefreq>${page.changefreq}</changefreq>\n`;
    urls += `    <priority>${page.priority}</priority>\n`;
    urls += `  </url>\n`;
  }

  if (supabase) {
    // ─── 2. 드럼 악보 (Drum Sheets) ───
    const BATCH_SIZE = 1000;
    const start = preorderPart > 0 ? (preorderPart - 1) * PREORDER_SITEMAP_SIZE : 0;
    let offset = start;
    let hasMore = true;

    while (hasMore) {
      let sheetQuery = supabase
        .from('drum_sheets')
        .select('slug, updated_at')
        .eq('is_active', true)
        .not('slug', 'is', null);
      sheetQuery = preorderPart > 0
        ? sheetQuery.eq('sales_type', 'PREORDER')
        : sheetQuery.or('sales_type.is.null,sales_type.neq.PREORDER');
      // 한꺼번에 올린 곡은 created_at 이 같을 수 있어 id 로 순서를 고정한다 (빠짐·중복 방지)
      const { data: sheets, error } = await sheetQuery
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(offset, offset + BATCH_SIZE - 1);

      // 중간에 실패한 목록이 하루 동안 캐시되지 않게 한다
      if (error) {
        return new NextResponse('Temporarily unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
      if (!sheets || sheets.length === 0) {
        hasMore = false;
        break;
      }

      for (const sheet of sheets) {
        urls += `  <url>\n`;
        urls += `    <loc>${escapeXml(baseUrl)}/drum-sheet/${escapeXml(sheet.slug)}</loc>\n`;
        urls += `    <lastmod>${formatDate(sheet.updated_at)}</lastmod>\n`;
        urls += `    <changefreq>daily</changefreq>\n`;
        urls += `    <priority>0.8</priority>\n`;
        urls += `  </url>\n`;
      }

      offset += sheets.length;
      hasMore = sheets.length === BATCH_SIZE
        && (preorderPart === 0 || offset < start + PREORDER_SITEMAP_SIZE);
    }

    // ─── 2-1. 무료 드럼 레슨 ───
    if (preorderPart === 0 && FREE_LESSONS_PUBLIC_ENABLED) {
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
            urls += `    <lastmod>${formatDate(lesson.updated_at)}</lastmod>\n`;
        urls += `    <changefreq>weekly</changefreq>\n`;
        urls += `    <priority>0.7</priority>\n`;
        urls += `  </url>\n`;
      }
    }

    // ─── 3. 카테고리: ?category= 주소는 canonical 이 /categories 라 사이트맵에 넣지 않는다 ───

    // ─── 4. 컬렉션 (Collections) ───
    if (preorderPart === 0 && COLLECTIONS_PUBLIC_ENABLED) {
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

  if (!urls) return new NextResponse('Not Found', { status: 404 });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
