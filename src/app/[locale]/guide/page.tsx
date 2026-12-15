import type { Metadata } from 'next';
import GuidePage from '@/_pages/guide/page';
import { getLocalizedPageTitle } from '@/lib/seo/localizedPageTitle';
import { selfAlternates } from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await getLocalizedPageTitle('guidePage'), alternates: await selfAlternates('/guide') };
}

export default function Guide() {
  return <GuidePage />;
}
