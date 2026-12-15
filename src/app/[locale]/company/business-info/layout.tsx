import type { Metadata } from 'next';
import { selfAlternates } from '@/lib/seo/hreflang';

// 페이지가 'use client' 라 canonical·hreflang 은 여기서 정한다
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await selfAlternates('/company/business-info') };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
