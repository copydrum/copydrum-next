interface SystemEmail {
  to: string;
  subject: string;
  html: string;
  /** 같은 값으로 다시 부르면 24시간 안에는 한 번만 나간다 */
  idempotencyKey?: string;
  /** path 는 PDF 의 인터넷 주소. 메일 서비스가 직접 내려받아 첨부한다 */
  attachments?: { filename: string; path: string }[];
}

export const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 서버 전용. Resend 키는 Supabase 에만 있으므로 send-system-email 함수를 거쳐 보낸다. 실패하면 false. */
export async function sendSystemEmail(email: SystemEmail): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;

  try {
    const response = await fetch(`${url}/functions/v1/send-system-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, apikey: key },
      body: JSON.stringify(email),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200);
      // 첨부 서명 주소는 부를 때마다 달라서, 이미 접수된 메일을 다시 보내면 Resend 가 409(같은 키·다른 내용)로 막는다.
      // 두 번 나가지 않은 것이므로 보낸 것으로 본다.
      if (email.idempotencyKey && detail.includes('Resend 409')) {
        console.warn('[sendSystemEmail] 이미 접수된 메일:', email.idempotencyKey);
        return true;
      }
      console.error('[sendSystemEmail] 발송 실패:', response.status, detail);
    }
    return response.ok;
  } catch (error) {
    console.error('[sendSystemEmail] 발송 실패:', error);
    return false;
  }
}
