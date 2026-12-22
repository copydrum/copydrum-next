import type { NextRequest } from 'next/server';
import { isMailLocale } from './customerMailText';

/** 주문한 고객이 보던 사이트 언어 (미들웨어가 넣는 locale 쿠키). 주문 metadata 에 넣어 메일 언어로 쓴다. */
export function siteLocaleMetadata(request: NextRequest): { site_locale?: string } {
  const locale = request.cookies.get('locale')?.value;
  return isMailLocale(locale) ? { site_locale: locale } : {};
}
