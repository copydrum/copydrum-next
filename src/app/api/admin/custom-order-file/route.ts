import { NextRequest, NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { signCustomOrderFile } from '@/lib/customOrderFile.server';

/** 관리자가 주문제작 완성본을 열 때: 5분짜리 서명 주소로 넘긴다 (고객의 다운로드 횟수는 그대로) */
export async function GET(request: NextRequest) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const path = request.nextUrl.searchParams.get('path');
  const url = path ? await signCustomOrderFile(path, { expiresIn: 300 }) : null;
  if (!url) return NextResponse.json({ error: '파일을 찾을 수 없습니다.' }, { status: 404 });

  const response = NextResponse.redirect(url, 302);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
