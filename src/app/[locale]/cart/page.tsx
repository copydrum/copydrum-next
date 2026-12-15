import type { Metadata } from 'next';
import CartPage from '@/_pages/cart/page';
import { getLocalizedPageTitle } from '@/lib/seo/localizedPageTitle';

export async function generateMetadata(): Promise<Metadata> {
  // 장바구니는 사람마다 다른 페이지라 검색에 올리지 않는다
  return { title: await getLocalizedPageTitle('cartPage'), robots: { index: false, follow: true } };
}

export default function Cart() {
  return <CartPage />;
}
