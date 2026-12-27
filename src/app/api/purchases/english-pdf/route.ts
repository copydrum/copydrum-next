import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/requireUser';
import { englishEditionTitle } from '@/lib/sheetPdf';
import { sheetPdfFileName, signSheetPdf } from '@/lib/sheetPdf.server';
import { createServiceRoleClient } from '@/lib/supabase/admin';

const DOWNLOADABLE_STATUSES = ['completed', 'payment_confirmed'];

/**
 * 구매한 교재·악보집의 영어판 다운로드.
 * 한국어판을 주는 supabase/functions/download 와 같은 기준(본인 주문, 결제 완료)으로 확인하고
 * 다운로드 기록도 똑같이 남긴 뒤 1분짜리 서명 주소를 돌려준다.
 */
export async function POST(request: NextRequest) {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  const orderItemId = typeof body?.orderItemId === 'string' ? body.orderItemId : '';
  if (!orderId || !orderItemId) {
    return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from('order_items')
    .select(
      'id, download_attempt_count, orders!inner (user_id, status, payment_status), drum_sheets (title, artist, pdf_url_en)',
    )
    .eq('id', orderItemId)
    .eq('order_id', orderId)
    .maybeSingle();
  if (error) {
    console.error('[english-pdf] 구매 확인 실패:', error.message);
    return NextResponse.json({ error: '구매 내역을 확인하지 못했습니다.' }, { status: 500 });
  }

  const item = data as any;
  const order = item?.orders;
  if (
    !order ||
    order.user_id !== authUser.id ||
    order.payment_status === 'awaiting_deposit' ||
    !DOWNLOADABLE_STATUSES.includes(String(order.status ?? '').toLowerCase())
  ) {
    return NextResponse.json({ error: '다운로드가 제한된 주문입니다.' }, { status: 403 });
  }

  const sheet = item.drum_sheets;
  if (!sheet?.pdf_url_en) {
    return NextResponse.json({ error: '영어판 파일을 찾을 수 없습니다. 고객센터로 문의해주세요.' }, { status: 404 });
  }

  const url = await signSheetPdf(sheet.pdf_url_en, {
    download: sheetPdfFileName(
      { artist: sheet.artist, title: englishEditionTitle(sheet.title) },
      `sheet-${orderItemId.slice(0, 8)}`,
    ),
  });
  if (!url) {
    return NextResponse.json({ error: '다운로드 링크를 만들지 못했습니다. 잠시 후 다시 시도해주세요.' }, { status: 500 });
  }

  // 환불할 때 받은 적이 있는지 확인하는 기록이므로 영어판만 받아도 남긴다
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  const { error: logError } = await supabase
    .from('order_items')
    .update({
      download_attempt_count: (item.download_attempt_count ?? 0) + 1,
      last_downloaded_at: new Date().toISOString(),
      ...(ip ? { last_download_ip: ip } : {}),
    })
    .eq('id', orderItemId);
  if (logError) console.error('[english-pdf] 다운로드 기록 실패:', logError.message);

  return NextResponse.json({ url });
}
