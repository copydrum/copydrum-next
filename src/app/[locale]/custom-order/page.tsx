import type { Metadata } from 'next';
import CustomOrderPage from '@/_pages/custom-order/page';
import { getLocalizedPageTitle } from '@/lib/seo/localizedPageTitle';
import { selfAlternates } from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await getLocalizedPageTitle('customOrder'), alternates: await selfAlternates('/custom-order') };
}

export default function CustomOrder() {
  return <CustomOrderPage />;
}
