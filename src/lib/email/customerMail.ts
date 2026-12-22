import { escapeHtml } from './sendSystemEmail';

/** 고객·관리자 메일이 함께 쓰는 틀과 언어·첨부 규칙 */
export const SITE = 'https://www.copydrum.com';

const KOREAN_METHODS = ['card', 'kakaopay', 'inicis', 'bank_transfer', 'virtual_account'];
const OVERSEAS_METHODS = ['paypal', 'lemonsqueezy', 'lemon_squeezy', 'dodo'];

export type MailLanguage = 'ko' | 'en' | 'both';

/** 결제수단으로 고객 언어를 정한다. 캐쉬·포인트 결제는 알 수 없어 두 언어를 함께 보낸다. */
export function mailLanguage(paymentMethod: string | null | undefined): MailLanguage {
  const method = String(paymentMethod ?? '').toLowerCase();
  if (KOREAN_METHODS.includes(method)) return 'ko';
  if (OVERSEAS_METHODS.includes(method)) return 'en';
  return 'both';
}

export const layout = (heading: string, body: string) =>
  `<div style="font-family:Arial,'Malgun Gothic',sans-serif;max-width:560px;margin:0 auto;color:#1f2937;line-height:1.7;font-size:14px;"><h2 style="color:#111827;font-size:18px;">${heading}</h2>${body}</div>`;

export const button = (href: string, label: string) =>
  `<p style="margin:24px 0;"><a href="${href}" style="background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;display:inline-block;">${label}</a></p>`;

export const pickLanguage = (language: MailLanguage, ko: string, en: string) =>
  language === 'ko' ? ko : language === 'en' ? en : `${ko}<hr style="border:0;border-top:1px solid #e5e7eb;margin:28px 0;"/>${en}`;

export interface MailSheet {
  title: string;
  artist: string | null;
  pdf_url: string | null;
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
export async function buildAttachments(sheets: MailSheet[]): Promise<{ attachments: MailAttachment[]; skipped: number }> {
  const sizes = await Promise.all(
    sheets.map(async (sheet) => {
      if (!sheet.pdf_url) return 0;
      try {
        const response = await fetch(sheet.pdf_url, { method: 'HEAD', signal: AbortSignal.timeout(8_000) });
        return response.ok ? Number(response.headers.get('content-length')) || 0 : 0;
      } catch {
        return 0;
      }
    }),
  );

  const attachments: MailAttachment[] = [];
  let total = 0;
  sheets.forEach((sheet, index) => {
    const size = sizes[index];
    if (!sheet.pdf_url || size <= 0 || total + size > MAX_ATTACH_BYTES) return;
    total += size;
    attachments.push({
      filename: `${songName(sheet).replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 120)}.pdf`,
      path: sheet.pdf_url,
    });
  });
  return { attachments, skipped: sheets.length - attachments.length };
}
