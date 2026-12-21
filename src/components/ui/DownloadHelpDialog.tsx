'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useDownloadHelpStore } from '@/stores/downloadHelpStore';
import { getLocaleFromPathname, getLocalizedUrl } from '@/lib/localeUrl';
import { isAndroid, isInAppBrowser } from '@/utils/browserEnv';

const TEXT = {
  ko: {
    title: '악보 저장이 안 되셨나요?',
    share: '파일로 저장하기',
    shareHint: "열리는 창에서 '파일에 저장'을 고르시면 됩니다.",
    inApp: (browser: string) =>
      `지금 화면은 앱 안에서 열린 화면이라 저장이 안 될 수 있습니다. ${browser}에서 열고 로그인하신 뒤 받아 주세요.`,
    normal: (browser: string) => `계속 안 되시면 ${browser}이나 PC에서 로그인하신 뒤 받아 주세요.`,
    openChrome: '크롬으로 열기',
    copy: '구매내역 주소 복사',
    copied: '복사했습니다. 브라우저 주소창에 붙여 넣어 주세요.',
    ask: '그래도 안 되시면 고객센터에 남겨 주세요. 파일을 보내드리겠습니다.',
    close: '닫기',
    safari: '사파리(Safari)',
    chrome: '크롬(Chrome)',
  },
  en: {
    title: 'Trouble saving your sheet music?',
    share: 'Save the file',
    shareHint: 'Choose "Save to Files" in the window that opens.',
    inApp: (browser: string) =>
      `This page is open inside another app, which may block saving. Please open it in ${browser}, sign in, and download again.`,
    normal: (browser: string) => `If it still doesn't work, please sign in with ${browser} or on a computer and download again.`,
    openChrome: 'Open in Chrome',
    copy: 'Copy purchases link',
    copied: 'Copied. Paste it into your browser address bar.',
    ask: 'Still not working? Contact support and we will send you the file.',
    close: 'Close',
    safari: 'Safari',
    chrome: 'Chrome',
  },
};

const canShareFiles = (files: File[]) => {
  try {
    return files.length > 0 && typeof navigator.share === 'function' && !!navigator.canShare?.({ files });
  } catch {
    return false;
  }
};

export default function DownloadHelpDialog() {
  const { i18n } = useTranslation();
  const pathname = usePathname();
  const { open, files, close } = useDownloadHelpStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setCopied(false);
  }, [open]);

  if (!open) return null;

  const text = i18n.language === 'ko' ? TEXT.ko : TEXT.en;
  const android = isAndroid();
  const inApp = isInAppBrowser();
  const browser = android ? text.chrome : text.safari;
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
      window.prompt(text.copy, purchasesUrl);
    }
  };

  const button = 'w-full rounded-xl px-5 py-3 text-sm font-semibold transition-colors';

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="download-help-title">
      <div className="absolute inset-0 bg-black/50" onClick={close} />
      <div className="relative mx-auto w-[90%] max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="download-help-title" className="text-lg font-bold text-gray-900">{text.title}</h2>
        {canShareFiles(files) && (
          <div>
            <button type="button" onClick={share} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
              {text.share}
            </button>
            <p className="mt-1.5 text-xs text-gray-500">{text.shareHint}</p>
          </div>
        )}
        <p className="text-sm leading-relaxed text-gray-700">{inApp ? text.inApp(browser) : text.normal(browser)}</p>
        {inApp && android && (
          <a
            href={`intent://${purchasesUrl.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`}
            className={`${button} block bg-gray-900 text-center text-white`}
          >
            {text.openChrome}
          </a>
        )}
        <button type="button" onClick={copy} className={`${button} bg-gray-100 text-gray-800 hover:bg-gray-200`}>
          {text.copy}
        </button>
        {copied && <p className="text-xs font-medium text-blue-600" role="status">{text.copied}</p>}
        <p className="text-xs text-gray-500">{text.ask}</p>
        <button type="button" onClick={close} className="w-full py-1 text-sm text-gray-500">{text.close}</button>
      </div>
    </div>
  );
}
