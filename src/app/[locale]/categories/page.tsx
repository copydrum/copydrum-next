import type { Metadata } from 'next';
import CategoriesPage from '@/_pages/categories/page';
import { loadCategoriesInitialData } from '@/lib/categories/serverInitial';
import { getServerCategoriesPageSeo } from '@/lib/seo/serverSeo';
import {
  getLocaleFromHeaders,
  canonicalFor,
  buildLanguageAlternates,
} from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocaleFromHeaders();
  const seo = getServerCategoriesPageSeo(locale);
  const canonical = canonicalFor(locale, '/categories');

  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: {
      canonical,
      languages: buildLanguageAlternates('/categories'),
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonical,
      siteName: 'COPYDRUM',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
    },
  };
}

export default async function Categories({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (key: string) => (typeof sp[key] === 'string' ? (sp[key] as string) : undefined);
  const locale = await getLocaleFromHeaders();
  const initialData = await loadCategoriesInitialData(locale, {
    category: pick('category'),
    search: pick('search'),
    artist: pick('artist'),
    album: pick('album'),
    type: pick('type'),
  });
  return <CategoriesPage initialData={initialData} />;
}
