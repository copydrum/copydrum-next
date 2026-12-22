import { NextRequest, NextResponse } from 'next/server';
import { sendPendingOrderReceipts } from '@/lib/email/orderReceipt.server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** 1분마다: 새로 결제된 주문에 악보 PDF 를 첨부한 결제 완료 메일을 보낸다 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendPendingOrderReceipts());
  } catch (error) {
    console.error('[cron/order-receipts] 실패:', error);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
