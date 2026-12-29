import { isAutoPreorderDescription } from '@/lib/preorder/description';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { denyUnlessAdmin } from '@/lib/auth/requireAdmin';
import { revalidateDrumSheetPages, revalidateHomeBooks } from '@/lib/revalidateSheetPage';
import { notifyPreorderCompleted } from '@/lib/preorder/notifications.server';
import { tryGenerateNormalizedKey } from '@/lib/utils/normalizedKey';

// ✅ Service Role Key가 있으면 Admin 권한으로 RLS 우회
function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  if (serviceRoleKey) {
    return createClient(url, serviceRoleKey);
  }

  console.warn('[product-update] ⚠️ Service Role Key 없음 → Anon Key 사용 (RLS 적용됨)');
  return createClient(url, anonKey);
}

/**
 * PATCH /api/admin/products/[id]
 * 
 * 상품 정보를 업데이트합니다.
 * PDF가 새로 추가되고 상품이 PREORDER 상태인 경우, 자동으로 완료 처리를 수행합니다.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const { id: productId } = await params;
    const updateData = await request.json();

    if (!productId) {
      return NextResponse.json(
        { success: false, error: '상품 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // ============================================================
    // 1단계: 기존 상품 정보 조회
    // ============================================================
    const { data: existingProduct, error: fetchError } = await supabase
      .from('drum_sheets')
      .select('id, sales_type, pdf_url, title, artist, description')
      .eq('id', productId)
      .single();

    if (fetchError || !existingProduct) {
      console.error('[product-update] ❌ 상품 조회 실패:', fetchError);
      return NextResponse.json(
        {
          success: false,
          error: '상품을 찾을 수 없습니다.',
          details: fetchError?.message,
        },
        { status: 404 }
      );
    }

    const wasPreorder = existingProduct.sales_type === 'PREORDER';
    const hadPdfUrl = !!existingProduct.pdf_url;
    const newPdfUrl = updateData.pdf_url;

    // ============================================================
    // 2단계: 상품 정보 업데이트
    // ============================================================
    const finalUpdateData: any = { ...updateData };

    // PDF가 새로 추가되었고, 기존에 PREORDER였던 경우 → INSTANT로 전환
    if (wasPreorder && !hadPdfUrl && newPdfUrl && newPdfUrl.trim()) {
      finalUpdateData.sales_type = 'INSTANT';
      if (isAutoPreorderDescription(finalUpdateData.description ?? existingProduct.description)) {
        finalUpdateData.description = null;
      }
      console.log(`[product-update] 🔄 PREORDER → INSTANT 전환: ${productId} (${existingProduct.title})`);
    }

    const artistForKey = String(finalUpdateData.artist ?? existingProduct.artist ?? '').trim();
    const titleForKey = String(finalUpdateData.title ?? existingProduct.title ?? '').trim();
    let normalizedKey = tryGenerateNormalizedKey(artistForKey, titleForKey);
    if (normalizedKey) {
      const { data: duplicate } = await supabase
        .from('drum_sheets')
        .select('id')
        .eq('normalized_key', normalizedKey)
        .neq('id', productId)
        .maybeSingle();

      if (duplicate) {
        normalizedKey = `${normalizedKey}${productId.slice(0, 8)}`;
      }

      finalUpdateData.normalized_key = normalizedKey;
    }

    const { data: updatedProduct, error: updateError } = await supabase
      .from('drum_sheets')
      .update(finalUpdateData)
      .eq('id', productId)
      .select('id, title, artist, sales_type, pdf_url, slug')
      .single();

    if (updateError) {
      console.error('[product-update] ❌ 상품 업데이트 실패:', updateError);
      return NextResponse.json(
        {
          success: false,
          error: '상품 업데이트에 실패했습니다.',
          details: updateError.message,
        },
        { status: 500 }
      );
    }

    if (!updatedProduct) {
      return NextResponse.json(
        {
          success: false,
          error: '상품 업데이트 후 데이터를 가져올 수 없습니다.',
        },
        { status: 500 }
      );
    }

    // ============================================================
    // 3단계: 선주문 완료 처리 (PDF가 새로 추가되고 PREORDER였던 경우)
    // ============================================================
    let message = '상품이 업데이트되었습니다.';
    if (wasPreorder && !hadPdfUrl && newPdfUrl && newPdfUrl.trim()) {
      try {
        const { sent, failed } = await notifyPreorderCompleted({
          id: productId,
          title: updatedProduct.title,
          artist: updatedProduct.artist,
          pdf_url: newPdfUrl.trim(),
        });
        message = `선주문이 완료 처리되었습니다. 고객 ${sent}명에게 완성 메일을 보냈습니다.`;
        if (failed.length > 0) {
          message += `\n\n메일을 보내지 못한 고객 (직접 알려 주세요): ${failed.join(', ')}`;
        }
      } catch (fulfillmentError) {
        console.error('[product-update] ❌ 선주문 완료 알림 중 오류:', fulfillmentError);
        message = 'PDF는 저장되었지만 고객에게 완성 메일을 보내지 못했습니다. 이 곡을 산 고객에게 직접 알려 주세요.';
      }
    }

    revalidateHomeBooks();
    if (updatedProduct.slug) {
      revalidateDrumSheetPages(updatedProduct.slug);
    }

    return NextResponse.json({
      success: true,
      data: updatedProduct,
      message,
    });

  } catch (error) {
    console.error('[product-update] 🔥 예외 발생:', error);
    return NextResponse.json(
      {
        success: false,
        error: '상품 업데이트 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
