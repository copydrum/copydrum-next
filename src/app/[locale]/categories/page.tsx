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
  const locale = await getLocaleFromHeaders();
  const params = Object.fromEntries(
    Object.entries(sp).map(([key, value]) => [key, typeof value === 'string' ? value : undefined]),
  );
  const initialData = await loadCategoriesInitialData(locale, params);
  return <CategoriesPage initialData={initialData} />;
}
