import type { Metadata } from 'next';
import CustomerSupportPage from '@/_pages/customer-support/page';
import { getLocalizedPageTitle } from '@/lib/seo/localizedPageTitle';
import { selfAlternates } from '@/lib/seo/hreflang';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await getLocalizedPageTitle('customerSupport'), alternates: await selfAlternates('/customer-support') };
}

export default function CustomerSupport() {
  return <CustomerSupportPage />;
}
