import { createServiceRoleClient } from '@/lib/supabase/admin';
import { escapeHtml, sendSystemEmail } from '@/lib/email/sendSystemEmail';

const ADMIN_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || 'copydrum@hanmail.net';
const SITE = 'https://www.copydrum.com';
const KOREAN_METHODS = ['card', 'kakaopay', 'inicis', 'bank_transfer', 'virtual_account'];
const OVERSEAS_METHODS = ['paypal', 'lemonsqueezy', 'lemon_squeezy', 'dodo'];

const layout = (heading: string, body: string) =>
  `<div style="font-family:Arial,'Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;color:#1f2937;line-height:1.7;font-size:14px;"><h2 style="color:#111827;font-size:18px;">${heading}</h2>${body}</div>`;

const button = (href: string, label: string) =>
  `<p style="margin:24px 0;"><a href="${href}" style="background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;">${label}</a></p>`;

/**
 * 결제된 선주문을 관리자에게 메일로 알린다.
 * 내용은 모두 DB 에서 읽고, 결제 완료된 선주문이며 아직 알리지 않은 주문만 보낸다 (누가 불러도 안전).
 */
export async function notifyAdminOfPreorder(orderId: string): Promise<'sent' | 'skipped' | 'failed'> {
  const supabase = createServiceRoleClient();
  const { data: order } = await supabase
    .from('orders')
    .select(
      'id, order_number, user_id, payment_status, payment_method, total_amount, payment_confirmed_at, expected_completion_date, metadata, order_items (sheet_title, price, drum_sheets (title, artist, sales_type))',
    )
    .eq('id', orderId)
    .maybeSingle();
  if (!order || order.payment_status !== 'paid') return 'skipped';

  const metadata = (order.metadata ?? {}) as Record<string, unknown>;
  if (metadata.preorder_alert_sent_at) return 'skipped';

  const items = ((order.order_items ?? []) as any[]).filter((item) => item.drum_sheets?.sales_type === 'PREORDER');
  if (items.length === 0) return 'skipped';

  const { data: profile } = await supabase.from('profiles').select('email').eq('id', order.user_id).maybeSingle();
  const names = items.map((item) => `${item.drum_sheets.artist ?? ''} - ${item.drum_sheets.title ?? item.sheet_title}`);
  const paidAt = order.payment_confirmed_at
    ? new Date(order.payment_confirmed_at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
    : '-';

  const sent = await sendSystemEmail({
    to: ADMIN_EMAIL,
    subject: `[카피드럼] 선주문 접수 - ${names[0]}${names.length > 1 ? ` 외 ${names.length - 1}곡` : ''}`,
    html: layout(
      '선주문이 들어왔습니다',
      `<ul>${items
        .map((item, i) => `<li><b>${escapeHtml(names[i])}</b> · ${Number(item.price ?? 0).toLocaleString('ko-KR')}원</li>`)
        .join('')}</ul>
       <p>완료 예정일: <b>${escapeHtml(order.expected_completion_date ?? '-')}</b><br/>
       주문번호: ${escapeHtml(order.order_number ?? order.id)}<br/>
       고객: ${escapeHtml(profile?.email ?? '-')}<br/>
       결제: ${escapeHtml(order.payment_method ?? '-')} · ${Number(order.total_amount ?? 0).toLocaleString('ko-KR')}원 · ${escapeHtml(paidAt)}</p>
       ${button(`${SITE}/admin`, '관리자 페이지 열기')}
       <p style="color:#6b7280;">악보 관리에서 이 곡에 PDF를 올리면 고객에게 완성 메일이 나갑니다.</p>`,
    ),
    idempotencyKey: `preorder-alert-${order.id}`,
  });
  if (!sent) return 'failed';

  // 그 사이 바뀐 metadata 를 덮어쓰지 않도록 다시 읽고 표시한다
  const { data: latest } = await supabase.from('orders').select('metadata').eq('id', order.id).maybeSingle();
  await supabase
    .from('orders')
    .update({
      metadata: { ...((latest?.metadata ?? metadata) as object), preorder_alert_sent_at: new Date().toISOString() },
    })
    .eq('id', order.id);
  return 'sent';
}

/** 선주문 곡의 PDF 가 올라왔을 때: 산 고객에게 완성 메일을 보내고 주문에 완성 시각을 남긴다. */
export async function notifyPreorderCompleted(sheet: { id: string; title: string; artist: string | null }) {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from('order_items')
    .select('order_id, orders!inner (id, user_id, status, payment_status, payment_method, metadata)')
    .eq('drum_sheet_id', sheet.id)
    .eq('orders.payment_status', 'paid')
    .not('orders.status', 'in', '(refunded,cancelled)');
  if (error) throw error;

  const orders = Array.from(
    new Map(((data ?? []) as any[]).map((row) => [row.orders.id, row.orders])).values(),
  ) as any[];
  if (orders.length === 0) return { sent: 0, failed: [] as string[] };

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email')
    .in('id', [...new Set(orders.map((order) => order.user_id))]);
  const emails = new Map((profiles ?? []).map((profile) => [profile.id, profile.email?.trim() as string | undefined]));

  const song = escapeHtml([sheet.artist, sheet.title].filter(Boolean).join(' - '));
  const ko = `<p>주문하신 <b>${song}</b> 드럼 악보가 완성되었습니다.<br/>구매내역에서 바로 다운로드하실 수 있습니다.</p>${button(`${SITE}/ko/purchases`, '악보 다운로드하기')}`;
  const en = `<p>Your pre-ordered drum sheet music for <b>${song}</b> is ready.<br/>You can download it now from your purchase history.</p>${button(`${SITE}/en/purchases`, 'Download your sheet')}`;

  const failed: string[] = [];
  let sent = 0;
  const mailed = new Set<string>();
  for (const order of orders) {
    const email = emails.get(order.user_id);
    let ok = Boolean(email && mailed.has(email));
    if (email && !ok) {
      const method = String(order.payment_method ?? '').toLowerCase();
      const korean = KOREAN_METHODS.includes(method);
      const overseas = OVERSEAS_METHODS.includes(method);
      // 캐쉬·포인트 결제는 어느 나라 고객인지 알 수 없어 두 언어를 함께 보낸다
      ok = await sendSystemEmail({
        to: email,
        subject: overseas
          ? `[CopyDrum] Your drum sheet is ready: ${sheet.title}`
          : `[카피드럼] 주문하신 '${sheet.title}' 악보가 완성되었습니다`,
        html: layout(overseas ? 'Your sheet music is ready' : '악보가 완성되었습니다', overseas ? en : korean ? ko : `${ko}<hr/>${en}`),
        idempotencyKey: `preorder-done-${sheet.id}-${order.id}`,
      });
      if (ok) {
        sent += 1;
        mailed.add(email);
      }
    }
    if (!ok) failed.push(email || `이메일 없음(${order.id.slice(0, 8)})`);

    const metadata = (order.metadata ?? {}) as Record<string, any>;
    await supabase
      .from('orders')
      .update({
        metadata: {
          ...metadata,
          preorder_completed: {
            ...(metadata.preorder_completed ?? {}),
            [sheet.id]: { at: new Date().toISOString(), emailed: ok },
          },
        },
      })
      .eq('id', order.id);
  }
  return { sent, failed };
}
