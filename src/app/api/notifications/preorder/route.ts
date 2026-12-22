import { NextRequest, NextResponse } from 'next/server';
import { notifyAdminOfPreorder } from '@/lib/preorder/notifications.server';

/**
 * 결제 완료 처리(completeOrderAfterPayment)는 관리자 브라우저에서도 돌아서 메일을 직접 못 보낸다 → 여기로 부른다.
 * 주문 번호만 받고 나머지는 DB 에서 확인하므로, 결제된 선주문이 아니거나 이미 알린 주문이면 아무 일도 하지 않는다.
 */
export async function POST(request: NextRequest) {
  const { orderId } = (await request.json().catch(() => ({}))) as { orderId?: string };
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ success: false, error: 'orderId required' }, { status: 400 });
  }
  try {
    const result = await notifyAdminOfPreorder(orderId);
    return NextResponse.json({ success: result !== 'failed' }, { status: result === 'failed' ? 502 : 200 });
  } catch (error) {
    console.error('[notifications/preorder] 알림 실패:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
