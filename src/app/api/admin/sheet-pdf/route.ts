import { NextRequest, NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { signSheetPdf } from '@/lib/sheetPdf.server';

/** 관리자가 비공개 악보 PDF 를 열 때: 5분짜리 서명 주소로 넘긴다 */
export async function GET(request: NextRequest) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const url = await signSheetPdf(request.nextUrl.searchParams.get('path'), { expiresIn: 300 });
  if (!url) return NextResponse.json({ error: 'PDF 파일을 찾을 수 없습니다.' }, { status: 404 });

  const response = NextResponse.redirect(url, 302);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
