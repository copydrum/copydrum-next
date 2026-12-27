import { CUSTOMER_MAIL_TEXT, isMailLocale, type CustomerMailText, type MailLocale } from './customerMailText';
import { signSheetPdf } from '@/lib/sheetPdf.server';
import { englishEditionTitle } from '@/lib/sheetPdf';
import { escapeHtml } from './sendSystemEmail';

/** 고객·관리자 메일이 함께 쓰는 틀과 언어·첨부 규칙 */
export const SITE = 'https://www.copydrum.com';

const KOREAN_METHODS = ['card', 'kakaopay', 'inicis', 'bank_transfer', 'virtual_account'];
const OVERSEAS_METHODS = ['paypal', 'lemonsqueezy', 'lemon_squeezy', 'dodo'];

/**
 * 고객에게 보낼 메일 언어. 주문할 때 보던 사이트 언어(metadata.site_locale)를 쓰고,
 * 그 기록이 없는 주문만 결제수단으로 짐작한다. 짐작할 수 없으면 한국어와 영어를 함께 보낸다.
 */
export function mailLocales(order: { payment_method?: string | null; metadata?: unknown }): MailLocale[] {
  const siteLocale = (order.metadata as { site_locale?: unknown } | null)?.site_locale;
  if (isMailLocale(siteLocale)) return [siteLocale];
  const method = String(order.payment_method ?? '').toLowerCase();
  if (KOREAN_METHODS.includes(method)) return ['ko'];
  if (OVERSEAS_METHODS.includes(method)) return ['en'];
  return ['ko', 'en'];
}

/** 언어마다 본문을 만들어 이어 붙인다 (보통 한 언어) */
export const composeBody = (locales: MailLocale[], render: (text: CustomerMailText, locale: MailLocale) => string) =>
  locales
    .map((locale) => render(CUSTOMER_MAIL_TEXT[locale], locale))
    .join('<hr style="border:0;border-top:1px solid #e5e7eb;margin:28px 0;"/>');

export const mailText = (locale: MailLocale): CustomerMailText => CUSTOMER_MAIL_TEXT[locale];

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));

export const purchasesUrl = (locale: MailLocale) => `${SITE}/${locale.toLowerCase()}/purchases`;

export const layout = (heading: string, body: string) =>
  `<div style="font-family:Arial,'Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;color:#1f2937;line-height:1.7;font-size:14px;"><h2 style="color:#111827;font-size:18px;">${heading}</h2>${body}</div>`;

export const button = (href: string, label: string) =>
  `<p style="margin:24px 0;"><a href="${href}" style="background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;">${label}</a></p>`;

export interface MailSheet {
  title: string;
  artist: string | null;
  pdf_url: string | null;
  /** 교재·악보집의 영어판 */
  pdf_url_en?: string | null;
}

export const songName = (sheet: { title: string; artist: string | null }) =>
  [sheet.artist, sheet.title].filter(Boolean).join(' - ');

export const songHtml = (sheet: { title: string; artist: string | null }) => escapeHtml(songName(sheet));

export interface MailAttachment {
  filename: string;
  path: string;
}

/** 메일 서비스마다 받는 크기 한도가 달라(인코딩하면 1.37배) 안전하게 15MB 까지만 첨부한다 */
const MAX_ATTACH_BYTES = 15 * 1024 * 1024;

/** 한도 안에서 담을 수 있는 PDF 만 첨부로 만든다. 못 담은 곡은 구매내역 버튼으로 받는다. */
export async function buildAttachments(
  products: MailSheet[],
): Promise<{ attachments: MailAttachment[]; skipped: number }> {
  // 영어판이 있는 책은 두 파일을 모두 첨부한다
  const sheets = products.flatMap((sheet) =>
    sheet.pdf_url_en
      ? [sheet, { title: englishEditionTitle(sheet.title), artist: sheet.artist, pdf_url: sheet.pdf_url_en }]
      : [sheet],
  );
  const files = await Promise.all(
    sheets.map(async (sheet) => {
      try {
        // 메일 서비스가 내려받을 수 있게 1시간짜리 서명 주소를 준다
        const url = await signSheetPdf(sheet.pdf_url, { expiresIn: 3600 });
        if (!url) return null;
        const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(8_000) });
        const size = response.ok ? Number(response.headers.get('content-length')) || 0 : 0;
        return size > 0 ? { url, size } : null;
      } catch {
        return null;
      }
    }),
  );

  const attachments: MailAttachment[] = [];
  let total = 0;
  sheets.forEach((sheet, index) => {
    const file = files[index];
    if (!file || total + file.size > MAX_ATTACH_BYTES) return;
    total += file.size;
    attachments.push({
      filename: `${songName(sheet).replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 120)}.pdf`,
      path: file.url,
    });
  });
  return { attachments, skipped: sheets.length - attachments.length };
}
