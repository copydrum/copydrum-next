'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';

interface PasswordSettingsCardProps {
  /** 'guest': 비회원 구매 직후 결제 완료 화면에서 비밀번호 설정을 권유할 때 */
  variant?: 'default' | 'guest';
  email?: string | null;
}

export default function PasswordSettingsCard({ variant = 'default', email }: PasswordSettingsCardProps) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const isGuest = variant === 'guest';
  const text = {
    title: t(isGuest ? 'account.password.guestTitle' : 'account.password.title'),
    desc: isGuest
      ? t('account.password.guestDesc', { email: email || t('account.password.yourEmail') })
      : t('account.password.desc'),
    password: t('account.password.password'),
    passwordPlaceholder: t('account.password.passwordPlaceholder'),
    confirm: t('account.password.confirm'),
    confirmPlaceholder: t('account.password.confirmPlaceholder'),
    submit: t('account.password.submit'),
    saving: t('account.password.saving'),
    tooShort: t('account.password.tooShort'),
    mismatch: t('account.password.mismatch'),
    samePassword: t('account.password.samePassword'),
    weakPassword: t('account.password.weakPassword'),
    reauth: t('account.password.reauth'),
    failed: t('account.password.failed'),
    success: t('account.password.success'),
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError(text.tooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(text.mismatch);
      return;
    }

    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
        data: { password_set: true },
      });
      if (updateError) {
        if (updateError.code === 'same_password') setError(text.samePassword);
        else if (updateError.code === 'weak_password') setError(text.weakPassword);
        else if (updateError.code === 'reauthentication_needed') setError(text.reauth);
        else setError(text.failed);
        return;
      }
      setDone(true);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setError(text.failed);
    } finally {
      setSaving(false);
    }
  };

  const containerClass = isGuest
    ? 'bg-amber-50 border border-amber-200 rounded-lg p-6'
    : 'bg-gray-50 border border-gray-200 rounded-lg p-6';

  return (
    <div className={containerClass}>
      <div className="flex items-start gap-2 mb-2">
        <i className={`ri-lock-password-line text-xl ${isGuest ? 'text-amber-600' : 'text-gray-700'}`} />
        <h4 className="text-lg font-semibold text-gray-900">{text.title}</h4>
      </div>

      {done ? (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {text.success}
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-600 mb-4">{text.desc}</p>
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{text.password}</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={text.passwordPlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{text.confirm}</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={text.confirmPlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className={`px-6 py-3 rounded-lg font-semibold text-white transition ${
                  saving ? 'bg-blue-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {saving ? text.saving : text.submit}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
