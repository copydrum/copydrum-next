import { createServiceRoleClient } from '@/lib/supabase/admin';
import { sendSystemEmail } from './sendSystemEmail';
import {
  SITE,
  buildAttachments,
  button,
  layout,
  mailLanguage,
  pickLanguage,
  songHtml,
  songName,
  type MailSheet,
} from './customerMail';

/** 이 시각 뒤에 결제된 주문부터 보낸다 (예전 주문에 한꺼번에 나가지 않게) */
const RECEIPTS_START_AT = '2026-12-22T01:03:15Z';
const LOOKBACK_HOURS = 72;
/** 결제 직후에는 웹훅·확인 처리가 주문을 이어서 고치므로 잠깐 기다렸다가 보낸다 */
const SETTLE_SECONDS = 30;
const MAX_ATTEMPTS = 5;
const MAX_PER_RUN = 20;

interface ReceiptOrder {
  id: string;
  order_number: string | null;
  payment_method: string | null;
  expected_completion_date: string | null;
  sheets: (MailSheet & { sales_type: string | null })[];
}

/** 결제 완료 메일 한 통을 만든다: 받을 수 있는 곡은 PDF 첨부, 선주문 곡은 완료 예정일 안내 */
export async function composeOrderReceipt(order: ReceiptOrder) {
  const ready = order.sheets.filter((sheet) => sheet.pdf_url);
  const making = order.sheets.filter((sheet) => !sheet.pdf_url && sheet.sales_type === 'PREORDER');
  const { attachments, skipped } = await buildAttachments(ready);
  const language = mailLanguage(order.payment_method);
  const list = (sheets: MailSheet[]) => `<ul>${sheets.map((sheet) => `<li><b>${songHtml(sheet)}</b></li>`).join('')}</ul>`;

  const [year, month, day] = (order.expected_completion_date ?? '').split('-').map(Number);
  const dateKo = day ? `${month}월 ${day}일까지` : '영업일 기준 2~3일 안에';
  const dateEn = day
    ? `by ${new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })} (Korea time)`
    : 'within 2–3 business days (Korea time)';

  let ko = '<p>카피드럼에서 구매해 주셔서 감사합니다. 결제가 완료되었습니다.</p>';
  let en = '<p>Thank you for your purchase at CopyDrum. Your payment is complete.</p>';
  if (ready.length > 0) {
    ko += `<p>${attachments.length > 0 ? '악보 PDF를 이 메일에 첨부했습니다.' : '아래 버튼을 눌러 악보를 다운로드해 주세요.'}</p>${list(ready)}`;
    en += `<p>${attachments.length > 0 ? 'Your sheet music is attached to this email as a PDF.' : 'Use the button below to download your sheet music.'}</p>${list(ready)}`;
    if (attachments.length > 0 && skipped > 0) {
      ko += '<p>용량이 커서 첨부하지 못한 악보는 구매내역에서 받으실 수 있습니다.</p>';
      en += '<p>Some files were too large to attach. You can download them from your purchase history.</p>';
    }
  }
  if (making.length > 0) {
    ko += `<p>아래 선주문 악보는 제작 중이며, <b>${dateKo}</b> 완성해 이메일로 보내드리겠습니다.</p>${list(making)}`;
    en += `<p>The pre-ordered sheet music below is being transcribed. We will email it to you <b>${dateEn}</b>.</p>${list(making)}`;
  }
  ko += `<p>구매하신 악보는 구매내역에서 언제든지 다시 다운로드하실 수 있습니다.</p>${button(`${SITE}/ko/purchases`, '구매내역 보기')}<p style="color:#6b7280;">주문번호: ${order.order_number ?? order.id}</p>`;
  en += `<p>You can download your purchases again anytime from your purchase history.</p>${button(`${SITE}/en/purchases`, 'View my purchases')}<p style="color:#6b7280;">Order number: ${order.order_number ?? order.id}</p>`;

  const first = order.sheets[0];
  const more = order.sheets.length - 1;
  const onlyMaking = ready.length === 0 && making.length > 0;
  return {
    subject:
      language === 'en'
        ? `[CopyDrum] ${onlyMaking ? 'Pre-order confirmed' : 'Your drum sheet music'}: ${songName(first)}${more > 0 ? ` and ${more} more` : ''}`
        : `[카피드럼] ${onlyMaking ? '선주문이 접수되었습니다' : '구매하신 악보입니다'} - ${songName(first)}${more > 0 ? ` 외 ${more}곡` : ''}`,
    html: layout(language === 'en' ? 'Payment complete' : '결제가 완료되었습니다', pickLanguage(language, ko, en)),
    attachments,
  };
}

/**
 * 결제가 끝났는데 아직 메일을 안 보낸 주문을 찾아 보낸다 (1분마다 크론).
 * 결제 완료 처리는 여러 경로(PG 확인, 웹훅, 관리자 입금 확인 등)로 나뉘어 있어 주문 상태를 기준으로 찾는다.
 */
export async function sendPendingOrderReceipts() {
  const supabase = createServiceRoleClient();
  const since = new Date(
    Math.max(Date.parse(RECEIPTS_START_AT), Date.now() - LOOKBACK_HOURS * 3_600_000),
  ).toISOString();
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_number, user_id, payment_method, expected_completion_date, metadata, order_items (sheet_title, drum_sheets (title, artist, pdf_url, sales_type))',
    )
    .eq('status', 'completed')
    .eq('payment_status', 'paid')
    .gte('payment_confirmed_at', since)
    .lte('payment_confirmed_at', new Date(Date.now() - SETTLE_SECONDS * 1000).toISOString())
    .order('payment_confirmed_at', { ascending: true })
    .limit(1000);
  if (error) throw error;

  const targets = ((data ?? []) as any[])
    .filter((order) => {
      const metadata = order.metadata ?? {};
      // 나만의 악보집 주문은 완성 안내가 따로 나간다
      if (metadata.custom_order_id || metadata.type === 'my_book_grant') return false;
      if (metadata.receipt_email?.sent || (metadata.receipt_email?.attempts ?? 0) >= MAX_ATTEMPTS) return false;
      return (order.order_items ?? []).some((item: any) => item.drum_sheets);
    })
    .slice(0, MAX_PER_RUN);
  if (targets.length === 0) return { sent: 0, failed: 0 };

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email')
    .in('id', [...new Set(targets.map((order) => order.user_id))]);
  const emails = new Map((profiles ?? []).map((profile) => [profile.id, profile.email?.trim() as string | undefined]));

  let sent = 0;
  let failed = 0;
  for (const order of targets) {
    const email = emails.get(order.user_id);
    let ok = false;
    if (email) {
      const mail = await composeOrderReceipt({
        ...order,
        sheets: order.order_items.map((item: any) => item.drum_sheets).filter(Boolean),
      });
      ok = await sendSystemEmail({ to: email, ...mail, idempotencyKey: `receipt-${order.id}` });
    }
    if (ok) sent += 1;
    else {
      failed += 1;
      console.error('[order-receipt] 발송 실패:', order.id, email ? '' : '이메일 없음');
    }

    // 그 사이 바뀐 metadata 를 덮어쓰지 않도록 다시 읽고 표시한다
    const { data: latest } = await supabase.from('orders').select('metadata').eq('id', order.id).maybeSingle();
    const metadata = (latest?.metadata ?? {}) as Record<string, any>;
    await supabase
      .from('orders')
      .update({
        metadata: {
          ...metadata,
          receipt_email: {
            sent: ok,
            attempts: (metadata.receipt_email?.attempts ?? 0) + 1,
            at: new Date().toISOString(),
          },
        },
      })
      .eq('id', order.id);
  }
  return { sent, failed };
}
