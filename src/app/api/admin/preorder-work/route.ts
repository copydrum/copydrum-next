import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { buildPreorderWork } from '@/lib/preorder/workQueue';
import { createServiceRoleClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 1000;

/** 관리자 "선주문 작업": 결제가 끝났고 아직 PDF 가 없는 선주문 곡 목록 */
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const supabase = createServiceRoleClient();
  const rows: any[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('order_items')
      .select(
        'id, drum_sheets!inner (id, title, artist, youtube_url, thumbnail_url, sales_type, pdf_url, category_id), orders!inner (id, order_number, created_at, payment_confirmed_at, expected_completion_date, status, payment_status, order_items (drum_sheets (category_id)))',
      )
      .eq('drum_sheets.sales_type', 'PREORDER')
      .or('pdf_url.is.null,pdf_url.eq.', { referencedTable: 'drum_sheets' })
      .eq('orders.payment_status', 'paid')
      .not('orders.status', 'in', '(refunded,cancelled)')
      .order('id')
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      console.error('[admin/preorder-work] 조회 실패:', error);
      return NextResponse.json({ success: false, error: '선주문 목록을 불러오지 못했습니다.' }, { status: 500 });
    }
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE_SIZE) break;
  }
  return NextResponse.json({ success: true, items: buildPreorderWork(rows) });
}
