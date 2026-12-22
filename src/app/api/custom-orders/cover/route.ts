import { NextRequest, NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { getAuthenticatedUser } from '@/lib/auth/requireUser';
import { signCustomOrderFile } from '@/lib/customOrderFile.server';
import { createServiceRoleClient } from '@/lib/supabase/admin';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** 악보집 표지: 주문한 본인과 관리자만 5분짜리 서명 주소로 넘긴다 */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });

  const orderId = request.nextUrl.searchParams.get('orderId') ?? '';
  if (!UUID.test(orderId)) return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });

  const { data: order } = await createServiceRoleClient()
    .from('custom_orders')
    .select('user_id, cover_file_path')
    .eq('id', orderId)
    .maybeSingle();
  if (order?.user_id !== user.id) {
    const denied = await denyUnlessAdmin();
    if (denied) return denied;
  }

  const url = order?.cover_file_path ? await signCustomOrderFile(order.cover_file_path, { expiresIn: 300 }) : null;
  if (!url) return NextResponse.json({ error: '표지 파일을 찾을 수 없습니다.' }, { status: 404 });

  const response = NextResponse.redirect(url, 302);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
