import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/requireUser';
import {
  getCustomOrderDownloadBlock,
  getCustomOrderFilePath,
  normalizeCompletedFiles,
} from '@/lib/customOrderDownload';
import { signCustomOrderFile } from '@/lib/customOrderFile.server';
import { createServiceRoleClient } from '@/lib/supabase/admin';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const MAX_COUNT_RETRIES = 5;

const fail = (code: string, status: number) => NextResponse.json({ code }, { status });

/**
 * 주문제작 완성본 다운로드.
 * 본인 주문·횟수·기간을 확인하고 횟수를 1 올린 뒤 1분짜리 서명 주소를 돌려준다.
 */
export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) return fail('login', 401);

  const body = (await request.json().catch(() => null)) as { orderId?: unknown; fileIndex?: unknown } | null;
  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  const fileIndex = body?.fileIndex;
  if (!UUID.test(orderId) || typeof fileIndex !== 'number' || !Number.isInteger(fileIndex) || fileIndex < 0) {
    return fail('bad_request', 400);
  }

  const service = createServiceRoleClient();

  // 동시에 여러 번 눌러도 한도를 넘지 않도록, 읽은 횟수가 그대로일 때만 올리고 어긋나면 다시 읽는다
  for (let attempt = 0; attempt < MAX_COUNT_RETRIES; attempt += 1) {
    const { data: order, error } = await service
      .from('custom_orders')
      .select(
        'status, song_title, completed_pdf_url, completed_pdf_filename, download_count, max_download_count, download_expires_at',
      )
      .eq('id', orderId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      console.error('[custom-orders/download] 주문 조회 실패:', orderId, error);
      return fail('server', 500);
    }
    if (!order || order.status === 'cancelled') return fail('not_found', 404);

    const files = normalizeCompletedFiles(order);
    const block = getCustomOrderDownloadBlock(order, files.length);
    if (block) return fail(block, block === 'no_file' ? 404 : 403);

    const file = files[fileIndex];
    const path = getCustomOrderFilePath(file?.url);
    if (!path) return fail('no_file', 404);

    const url = await signCustomOrderFile(path, { expiresIn: 60, download: file.filename });
    if (!url) return fail('server', 500);

    const downloadCount = (order.download_count ?? 0) + 1;
    const update = service.from('custom_orders').update({ download_count: downloadCount }).eq('id', orderId);
    const { data: updated, error: updateError } = await (order.download_count === null
      ? update.is('download_count', null)
      : update.eq('download_count', order.download_count)
    ).select('id');
    if (updateError) {
      console.error('[custom-orders/download] 횟수 기록 실패:', orderId, updateError);
      return fail('server', 500);
    }
    if (updated.length > 0) {
      return NextResponse.json({ url, downloadCount }, { headers: { 'Cache-Control': 'no-store' } });
    }
  }
  return fail('busy', 409);
}
