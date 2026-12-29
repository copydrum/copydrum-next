import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { PREORDER_SITEMAP_LANGS, PREORDER_SITEMAP_SIZE } from '@/lib/seo/preorderSitemap';

/**
 * Sitemap Index - /sitemap.xml
 * 17개 언어별 사이트맵 파일 목록을 제공합니다.
 * 
 * next.config.ts의 beforeFiles rewrite로 /sitemap.xml → /api/sitemap 매핑됨
 */

const SUPPORTED_LANG_PATHS = [
  'en', 'ko', 'ja', 'zh-cn', 'zh-tw',
  'de', 'fr', 'es', 'vi', 'th', 'hi',
  'id', 'pt', 'ru', 'it', 'tr', 'uk',
];

const BASE_DOMAIN = 'https://www.copydrum.com';

// 구매 후 제작 악보 사이트맵이 몇 개 필요한지 센다. 못 세면 null
async function countPreorderParts(): Promise<number | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const { count, error } = await createClient(url, key)
    .from('drum_sheets')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)
    .not('slug', 'is', null)
    .eq('sales_type', 'PREORDER');
  return error || count === null ? null : Math.ceil(count / PREORDER_SITEMAP_SIZE);
}

export const dynamic = 'force-dynamic';

export async function GET() {
  const preorderParts = await countPreorderParts();
  const names = [...SUPPORTED_LANG_PATHS];
  for (const lang of PREORDER_SITEMAP_LANGS) {
    for (let part = 1; part <= (preorderParts ?? 0); part += 1) names.push(`${lang}-preorder-${part}`);
  }
  const today = new Date().toISOString().split('T')[0];

  let sitemapEntries = '';
  for (const name of names) {
    sitemapEntries += `  <sitemap>\n`;
    sitemapEntries += `    <loc>${BASE_DOMAIN}/sitemap/${name}.xml</loc>\n`;
    sitemapEntries += `    <lastmod>${today}</lastmod>\n`;
    sitemapEntries += `  </sitemap>\n`;
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}</sitemapindex>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      // 곡 수를 못 셌으면 불완전한 목록이 오래 남지 않게 한다
      'Cache-Control': preorderParts === null ? 'no-store' : 'public, max-age=3600, s-maxage=86400',
    },
  });
}
