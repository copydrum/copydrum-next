const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent);

export const isAndroid = () => /Android/i.test(ua());

/** 구글·네이버·카카오톡·인스타그램 같은 앱 안에서 열린 화면인지 */
export const isInAppBrowser = () =>
  /GSA\/|NAVER\(inapp|KAKAOTALK|Instagram|FBAN|FBAV|DaumApps|\bLine\/|; wv\)/i.test(ua());
