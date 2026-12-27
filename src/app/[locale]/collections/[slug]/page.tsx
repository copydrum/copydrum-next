import { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';
import CollectionDetailClient from '@/_pages/collections/detail';
import { buildCollectionDetailSeoStrings } from '@/lib/seo';
import {
  getLocaleFromHeaders,
  canonicalFor,
  buildLanguageAlternates,
} from '@/lib/seo/hreflang';

function isUUID(str: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Generate metadata for SEO
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  // 한글 slug 는 퍼센트 인코딩된 채로 들어오므로 DB 조회 전에 디코딩한다 (drum-sheet 페이지와 동일).
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // 잘못된 인코딩이면 원래 값으로 조회
  }
  const locale = await getLocaleFromHeaders();
  const relativePath = `/collections/${slug}`;
  const canonical = canonicalFor(locale, relativePath);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      title: 'Collection Not Found',
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Fetch collection data
  const { data: collection } = await supabase
    .from('collections')
    .select('id, title, description, title_translations, description_translations, thumbnail_url, sale_price, original_price')
    .eq('slug', decodedSlug)
    .eq('is_active', true)
    .single();

  if (!collection) {
    return {
      title: 'Collection Not Found',
    };
  }

  const seoStrings = buildCollectionDetailSeoStrings(locale, collection);

  return {
    title: { absolute: seoStrings.title },
    description: seoStrings.description,
    alternates: {
      canonical,
      languages: buildLanguageAlternates(relativePath),
    },
    openGraph: {
      title: seoStrings.ogTitle,
      description: seoStrings.ogDescription,
      type: 'website',
      url: canonical,
      siteName: 'COPYDRUM',
      images: [
        {
          url: seoStrings.ogImage,
          width: 1200,
          height: 630,
          alt: seoStrings.ogTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: seoStrings.ogTitle,
      description: seoStrings.ogDescription,
      images: [seoStrings.ogImage],
    },
  };
}

export default async function CollectionDetailPage({ params }: PageProps) {
  const { slug } = await params;

  // 없거나 내린 컬렉션은 404 상태 코드 (예전엔 "Collection Not Found" 를 200 으로 보여 Soft 404 가 됐다)
  let decodedSlug = slug;
  try {
    decodedSlug = decodeURIComponent(slug);
  } catch {
    // 잘못된 인코딩이면 원래 값으로 조회
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return <CollectionDetailClient slug={slug} />;
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data: found, error } = await supabase
    .from('collections')
    .select('*')
    .eq(isUUID(decodedSlug) ? 'id' : 'slug', decodedSlug)
    .eq('is_active', true)
    .maybeSingle();
  if (!error && !found) notFound();
  if (error || !found) {
    // 조회 실패 시에는 예전처럼 브라우저에서 읽는다
    return <CollectionDetailClient slug={slug} />;
  }

  // 곡 목록도 서버에서 읽어 첫 HTML 에 넣는다 (예전엔 "불러오는 중..." 만 있어 구글이 Soft 404 로 판정)
  const { data: collectionSheets, error: sheetsError } = await supabase
    .from('collection_sheets')
    .select('drum_sheet_id, drum_sheets (id, title, artist, price, thumbnail_url, thumbnail_url_en, preview_image_url, difficulty, slug, sales_type)')
    .eq('collection_id', found.id);
  if (sheetsError) return <CollectionDetailClient slug={slug} />;
  const initialSheets = (collectionSheets || []).map((cs: any) => cs.drum_sheets).filter(Boolean);

  return <CollectionDetailClient slug={slug} initialCollection={found} initialSheets={initialSheets} />;
}
