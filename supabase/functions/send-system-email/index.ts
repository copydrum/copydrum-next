// 사이트 서버(Next.js)가 부르는 메일 발송 창구. 받는 사람·제목·본문을 그대로 Resend 로 보낸다.
// 권한: Authorization 이 이 프로젝트의 service role key 일 때만 (브라우저·anon 키로는 못 부른다).
// Secrets: RESEND_API_KEY, RESEND_FROM_EMAIL(선택)
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method !== "POST") return json(405, { ok: false, error: "Method not allowed" });

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!serviceKey || token !== serviceKey) return json(403, { ok: false, error: "Forbidden" });

  const resendApiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  if (!resendApiKey) return json(500, { ok: false, error: "RESEND_API_KEY is not configured" });

  let payload: {
    to?: string;
    subject?: string;
    html?: string;
    idempotencyKey?: string;
    attachments?: { filename: string; path: string }[];
  };
  try {
    payload = await req.json();
  } catch {
    return json(400, { ok: false, error: "Invalid JSON payload" });
  }
  const { to, subject, html, idempotencyKey, attachments } = payload;
  if (!to || !subject || !html) return json(400, { ok: false, error: "to, subject, html are required" });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: Deno.env.get("RESEND_FROM_EMAIL") || "noreply@copydrum.com",
      to: [to],
      subject,
      html,
      ...(attachments?.length ? { attachments } : {}),
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("[send-system-email] Resend error:", res.status, text);
    return json(502, { ok: false, error: `Resend ${res.status}` });
  }
  return json(200, { ok: true });
});
