import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/requireUser';
import { createServiceRoleClient } from '@/lib/supabase/admin';

/** 결제 확인창에서 선주문 안내(제작 상품·단순 변심 환불 불가)에 동의한 시각을 주문에 남긴다. body: { locale } */
export async function POST(request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });

  const { orderId } = await params;
  const { locale } = (await request.json().catch(() => ({}))) as { locale?: unknown };

  const supabase = createServiceRoleClient();
  const { data: order } = await supabase
    .from('orders')
    .select('id, metadata')
    .eq('id', orderId)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();
  if (!order) return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });

  const { error } = await supabase
    .from('orders')
    .update({
      metadata: {
        ...((order.metadata ?? {}) as Record<string, unknown>),
        preorder_consent: { at: new Date().toISOString(), locale: String(locale ?? '').slice(0, 10) },
      },
    })
    .eq('id', order.id)
    .eq('status', 'pending');
  if (error) {
    console.error('[preorder-consent] 기록 실패:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
