import { NextRequest, NextResponse } from 'next/server';
import { signSheetPdf } from '@/lib/sheetPdf.server';
import { createServiceRoleClient } from '@/lib/supabase/admin';

/** 무료(0원) 악보 다운로드. 가격을 서버에서 확인한 뒤 1분짜리 서명 주소를 돌려준다. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const sheetId = typeof body?.sheetId === 'string' ? body.sheetId : '';
  if (!/^[0-9a-f-]{36}$/i.test(sheetId)) {
    return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  }

  const { data: sheet, error } = await createServiceRoleClient()
    .from('drum_sheets')
    .select('price, pdf_url')
    .eq('id', sheetId)
    .eq('is_active', true)
    .maybeSingle();
  if (error) {
    console.error('[free-sheet-download] 악보 조회 실패:', error);
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
  if (!sheet) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  if (sheet.price !== 0) return NextResponse.json({ error: 'NOT_FREE' }, { status: 403 });

  const url = await signSheetPdf(sheet.pdf_url);
  if (!url) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  return NextResponse.json({ url });
}
