'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { getSiteUrl } from '@/lib/siteUrl';
import { useGuestCheckoutStore } from '@/stores/guestCheckoutStore';
import { useGuestCartStore } from '@/stores/guestCartStore';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GuestCheckoutModal() {
  const { t, i18n } = useTranslation();
  const { isOpen, close, pendingSheet, cartCheckout } = useGuestCheckoutStore();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [existingEmail, setExistingEmail] = useState('');
  const [setupMailSending, setSetupMailSending] = useState(false);
  const [setupMailSent, setSetupMailSent] = useState(false);

  const text = {
    title: t('account.guestCheckout.title'),
    desc: t('account.guestCheckout.desc'),
    placeholder: t('account.guestCheckout.placeholder'),
    button: t('account.guestCheckout.button'),
    loginInstead: t('account.guestCheckout.loginInstead'),
    invalidEmail: t('account.guestCheckout.invalidEmail'),
    exists: t('account.guestCheckout.exists'),
    failed: t('account.guestCheckout.failed'),
    cancel: t('account.guestCheckout.cancel'),
    noPassword: t('account.guestCheckout.noPassword'),
    sendSetupMail: t('account.guestCheckout.sendSetupMail'),
    setupMailSent: t('account.guestCheckout.setupMailSent'),
  };

  const handleSendSetupMail = async () => {
    if (!existingEmail) return;
    setSetupMailSending(true);
    setError('');
    try {
      const redirectBase = window.location.origin || getSiteUrl();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(existingEmail, {
        redirectTo: `${redirectBase}/auth/reset-password`,
      });
      if (resetError) {
        setError(text.failed);
        return;
      }
      setSetupMailSent(true);
    } catch {
      setError(text.failed);
    } finally {
      setSetupMailSending(false);
    }
  };

  if (!isOpen) return null;

  const loginHref = (() => {
    const path =
      typeof window !== 'undefined'
        ? window.location.pathname + window.location.search
        : '/';
    return `/auth/login?redirect=${encodeURIComponent(path)}`;
  })();

  const handleSubmit = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !EMAIL_RE.test(normalized)) {
      setError(text.invalidEmail);
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await fetch('/api/guest/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || text.failed);
        return;
      }
      if (json.exists) {
        setInfo(text.exists);
        setExistingEmail(normalized);
        setSetupMailSent(false);
        return;
      }

      let otpRes = await supabase.auth.verifyOtp({
        token_hash: json.tokenHash,
        type: 'magiclink',
      });
      if (otpRes.error) {
        otpRes = await supabase.auth.verifyOtp({
          token_hash: json.tokenHash,
          type: 'email',
        });
      }
      if (otpRes.error) {
        setError(text.failed);
        return;
      }

      const userId = otpRes.data?.user?.id ?? null;

      // 비밀번호 설정 메일 (검증된 Supabase 채널)
      try {
        const redirectBase = window.location.origin || getSiteUrl();
        await supabase.auth.resetPasswordForEmail(normalized, {
          redirectTo: `${redirectBase}/auth/reset-password`,
        });
      } catch {
        /* 메일 실패해도 진행 */
      }

      // 바로구매로 진입한 경우: 세션이 수립됐으니 곧바로 주문을 생성하고
      // 결제 페이지로 이동시킨다. (사용자가 바로구매를 다시 누를 필요가 없도록)
      if (pendingSheet && userId) {
        try {
          const orderRes = await fetch('/api/orders/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              items: [
                {
                  sheetId: pendingSheet.id,
                  title: pendingSheet.title,
                  price: pendingSheet.price,
                },
              ],
              amount: pendingSheet.price,
              description: pendingSheet.title,
            }),
          });
          const orderJson = await orderRes.json();
          if (orderJson?.success && orderJson.orderId) {
            window.location.href = `/payments/${orderJson.orderId}`;
            return;
          }
        } catch {
          /* 주문 생성 실패 시 아래 reload 폴백으로 진행 */
        }
      }

      // 장바구니 결제로 진입한 경우: 비회원 장바구니(localStorage)를 DB 로 병합한 뒤
      // 장바구니 페이지로 이동시킨다. (로그인 상태가 되어 자동으로 결제 화면으로 진행됨)
      if (cartCheckout && userId) {
        try {
          const guestIds = useGuestCartStore.getState().ids;
          if (guestIds.length > 0) {
            const { data: existing } = await supabase
              .from('cart_items')
              .select('sheet_id')
              .eq('user_id', userId);
            const existingIds = new Set((existing || []).map((r: any) => r.sheet_id));
            const toInsert = guestIds
              .filter((id) => !existingIds.has(id))
              .map((id) => ({ user_id: userId, sheet_id: id }));
            if (toInsert.length > 0) {
              await supabase.from('cart_items').insert(toInsert);
            }
            useGuestCartStore.getState().clear();
          }
        } catch {
          /* 병합 실패해도 장바구니 페이지로 진행 (DB 에 남은 항목으로 결제 가능) */
        }
        const locale = i18n.language || 'ko';
        window.location.href = `/${locale}/cart`;
        return;
      }

      // 세션이 수립됐으므로 현재 페이지를 새로고침하면 로그인 상태로 이어서 결제 가능
      window.location.reload();
    } catch {
      setError(text.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <i className="ri-flashlight-line text-blue-600 text-xl" />
            <h2 className="text-lg font-bold text-gray-900">{text.title}</h2>
          </div>
          <button
            onClick={close}
            className="text-gray-400 hover:text-gray-600"
            aria-label={text.cancel}
          >
            <i className="ri-close-line text-2xl" />
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-4">{text.desc}</p>

        {info && (
          <div className="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
            {info}{' '}
            <a href={loginHref} className="font-semibold underline">
              {text.loginInstead}
            </a>
            {existingEmail && (
              <div className="mt-2 border-t border-blue-200 pt-2">
                {setupMailSent ? (
                  <p>{text.setupMailSent}</p>
                ) : (
                  <>
                    <p className="mb-1">{text.noPassword}</p>
                    <button
                      type="button"
                      onClick={handleSendSetupMail}
                      disabled={setupMailSending}
                      className="font-semibold underline disabled:opacity-60"
                    >
                      {setupMailSending ? <i className="ri-loader-4-line animate-spin" /> : text.sendSetupMail}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        {error && (
          <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={text.placeholder}
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="mt-3 w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? <i className="ri-loader-4-line animate-spin" /> : text.button}
        </button>

        <a
          href={loginHref}
          className="mt-3 block text-center text-sm text-gray-500 hover:text-gray-700 underline"
        >
          {text.loginInstead}
        </a>
      </div>
    </div>
  );
}
