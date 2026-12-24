'use client';

import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { isDrumSolo } from '@/lib/preorder/schedule';

interface PreorderConsentDialogProps {
  /** 주문에 든 선주문 곡 */
  items: { category_id?: string | null }[];
  onAgree: () => void;
  onCancel: () => void;
}

/** 선주문 곡이 있을 때 결제 버튼을 누르면 한 번 뜨는 확인창 */
export default function PreorderConsentDialog({ items, onAgree, onCancel }: PreorderConsentDialogProps) {
  const { t } = useTranslation();
  // 드럼솔로는 제작 기간이 길어 안내가 다르다
  const hasSolo = items.some(isDrumSolo);
  const descriptionKey = !hasSolo
    ? 'preorderConsentDescription'
    : items.every(isDrumSolo)
      ? 'preorderConsentDescriptionSolo'
      : 'preorderConsentDescriptionMixed';
  const agreeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    agreeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="preorder-consent-title"
        className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="preorder-consent-title" className="break-keep text-lg font-bold text-gray-900">
          {t('checkout.preorderConsentTitle')}
        </h2>
        {!hasSolo && (
          <div className="mt-3 rounded-xl bg-blue-50 p-3">
            <p className="break-keep text-sm font-bold text-blue-700">{t('checkout.preorderFastTitle')}</p>
            <p className="mt-1 break-keep text-xs leading-relaxed text-gray-600">{t('checkout.preorderFastNote')}</p>
          </div>
        )}
        <p className="mt-3 break-keep text-sm leading-relaxed text-gray-700">
          {t(`checkout.${descriptionKey}`)}
        </p>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {t('checkout.cancel')}
          </button>
          <button
            ref={agreeRef}
            type="button"
            onClick={onAgree}
            className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            {t('checkout.preorderConsentAgree')}
          </button>
        </div>
      </div>
    </div>
  );
}
