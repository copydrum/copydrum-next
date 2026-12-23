'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useDownloadHelpStore } from '@/stores/downloadHelpStore';
import { getLocaleFromPathname, getLocalizedUrl } from '@/lib/localeUrl';
import { isAndroid, isInAppBrowser } from '@/utils/browserEnv';

const canShareFiles = (files: File[]) => {
  try {
    return files.length > 0 && typeof navigator.share === 'function' && !!navigator.canShare?.({ files });
  } catch {
    return false;
  }
};

export default function DownloadHelpDialog() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { open, files, close } = useDownloadHelpStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setCopied(false);
  }, [open]);

  if (!open) return null;

  const text = (key: string, values?: Record<string, string>) => t(`account.downloadHelp.${key}`, values ?? {});
  const android = isAndroid();
  const inApp = isInAppBrowser();
  const browser = android ? text('chrome') : text('safari');
  const purchasesUrl = `${window.location.origin}${getLocalizedUrl('/purchases', getLocaleFromPathname(pathname || '/'))}`;

  const share = async () => {
    try {
      await navigator.share({ files });
      close();
    } catch {
      // 손님이 공유 창을 닫은 경우 등: 안내창은 그대로 둔다
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(purchasesUrl);
      setCopied(true);
    } catch {
      window.prompt(text('copy'), purchasesUrl);
    }
  };

  const button = 'w-full rounded-xl px-5 py-3 text-sm font-semibold transition-colors';

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="download-help-title">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <div className="relative mx-auto w-[90%] max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="download-help-title" className="text-lg font-bold text-gray-900">{text('title')}</h2>
        {canShareFiles(files) && (
          <div>
            <button type="button" onClick={share} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
              {text('share')}
            </button>
            <p className="mt-1.5 text-xs text-gray-500">{text('shareHint')}</p>
          </div>
        )}
        <p className="text-sm leading-relaxed text-gray-700">{inApp ? text('inApp', { browser }) : text('normal', { browser })}</p>
        {inApp && android && (
          <a
            href={`intent://${purchasesUrl.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`}
            className={`${button} block bg-gray-900 text-center text-white`}
          >
            {text('openChrome')}
          </a>
        )}
        <button type="button" onClick={copy} className={`${button} bg-gray-100 text-gray-800 hover:bg-gray-200`}>
          {text('copy')}
        </button>
        {copied && <p className="text-xs font-medium text-blue-600" role="status">{text('copied')}</p>}
        <p className="text-xs text-gray-500">{text('ask')}</p>
        <button type="button" onClick={close} className="w-full py-1 text-sm text-gray-500">{text('close')}</button>
      </div>
    </div>
  );
}
