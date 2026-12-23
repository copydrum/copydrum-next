import type { Metadata } from 'next';
import EventSalePage from '@/_pages/event-sale/page';
import { getLocaleFromHeaders, canonicalFor, buildLanguageAlternates } from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocaleFromHeaders();
  const canonical = canonicalFor(locale, '/event-sale');
  const { title, subtitle: description } = (
    await import(`@/i18n/locales/${locale}/eventSale.json`).catch(() => import('@/i18n/locales/en/eventSale.json'))
  ).default.page as { title: string; subtitle: string };

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: buildLanguageAlternates('/event-sale'),
    },
  };
}

export default function Page() {
  return <EventSalePage />;
}
