import { createServiceRoleClient } from '@/lib/supabase/admin';
import { isDrumSolo, itemCompletionDate } from '@/lib/preorder/schedule';
import { sendSystemEmail } from './sendSystemEmail';
import {
  buildAttachments,
  button,
  composeBody,
  fill,
  layout,
  mailLocales,
  mailText,
  purchasesUrl,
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
  payment_confirmed_at?: string | null;
  metadata?: unknown;
  sheets: (MailSheet & { sales_type: string | null; category_id?: string | null })[];
}

/** 결제 완료 메일 한 통을 만든다: 받을 수 있는 곡은 PDF 첨부, 선주문 곡은 완료 예정일 안내 */
export async function composeOrderReceipt(order: ReceiptOrder) {
  const ready = order.sheets.filter((sheet) => sheet.pdf_url);
  const making = order.sheets.filter((sheet) => !sheet.pdf_url && sheet.sales_type === 'PREORDER');
  const { attachments, skipped } = await buildAttachments(ready);
  const locales = mailLocales(order);
  const list = (sheets: MailSheet[]) => `<ul>${sheets.map((sheet) => `<li><b>${songHtml(sheet)}</b></li>`).join('')}</ul>`;
  const attached = attachments.length > 0;
  // 드럼솔로는 제작 기간이 길어 예정일이 다르므로 나눠서 안내한다 (먼저 받는 곡부터)
  const makingGroups = [making.filter((sheet) => !isDrumSolo(sheet)), making.filter(isDrumSolo)]
    .filter((sheets) => sheets.length > 0)
    .map((sheets) => {
      // 날짜를 읽을 수 없으면 날짜 없는 안내로 보낸다
      const parsed = new Date(`${itemCompletionDate(order, sheets[0], order.sheets) ?? ''}T00:00:00Z`);
      return { sheets, solo: isDrumSolo(sheets[0]), dueDate: Number.isNaN(parsed.getTime()) ? null : parsed };
    });

  const body = composeBody(locales, (text, locale) => {
    const { receipt } = text;
    let html = `<p>${receipt.thanks}</p>`;
    if (ready.length > 0) {
      html += `<p>${attached ? receipt.attached : receipt.useButton}</p>${list(ready)}`;
      if (attached && skipped > 0) html += `<p>${receipt.tooLarge}</p>`;
    }
    for (const { sheets, solo, dueDate } of makingGroups) {
      const date = dueDate?.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
      html += `<p>${date ? fill(receipt.making, { date: `<b>${date}</b>` }) : solo ? receipt.makingNoDateSolo : receipt.makingNoDate}</p>${list(sheets)}`;
    }
    return `${html}<p>${receipt.again}</p>${button(purchasesUrl(locale), text.viewPurchases)}<p style="color:#6b7280;">${text.orderNumber}: ${order.order_number ?? order.id}</p>`;
  });

  const { brand, receipt } = mailText(locales[0]);
  const more = order.sheets.length - 1;
  const name = songName(order.sheets[0]) + (more > 0 ? fill(receipt.more, { count: more }) : '');
  return {
    subject: `[${brand}] ${fill(ready.length === 0 && making.length > 0 ? receipt.subjectPreorder : receipt.subject, { name })}`,
    html: layout(receipt.heading, body),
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
      'id, order_number, user_id, payment_method, expected_completion_date, payment_confirmed_at, metadata, order_items (sheet_title, drum_sheets (title, artist, pdf_url, pdf_url_en, sales_type, category_id))',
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
