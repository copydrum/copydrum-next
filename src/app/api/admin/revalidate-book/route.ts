import { NextRequest, NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { revalidateDrumSheetPages, revalidateHomeBooks } from '@/lib/revalidateSheetPage';

/**
 * POST /api/admin/revalidate-book { slug }
 * 교재·악보집 관리 화면은 브라우저에서 바로 저장하므로, 저장한 뒤 이 주소를 불러 첫 화면과 상품 페이지를 새로 만든다.
 */
export async function POST(request: NextRequest) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  revalidateHomeBooks();
  if (typeof body?.slug === 'string' && body.slug) revalidateDrumSheetPages(body.slug);

  return NextResponse.json({ success: true });
}
