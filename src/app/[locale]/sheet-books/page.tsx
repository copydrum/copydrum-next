import type { Metadata } from 'next';
import SheetBooksPage from '@/_pages/sheet-books/page';
import { getLocaleFromHeaders, canonicalFor, buildLanguageAlternates } from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocaleFromHeaders();
  const canonical = canonicalFor(locale, '/sheet-books');
  // 화면 글과 같은 번역 파일을 쓴다 (모르는 언어면 영어)
  const { title, description } = await import(`@/i18n/locales/${locale}/sheetBooks.json`)
    .catch(() => import('@/i18n/locales/en/sheetBooks.json'))
    .then((file) => file.default);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: buildLanguageAlternates('/sheet-books'),
    },
  };
}

export default function Page() {
  return <SheetBooksPage />;
}
