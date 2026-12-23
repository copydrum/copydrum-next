import ko from '@/i18n/locales/ko/freeLessons.json';
import en from '@/i18n/locales/en/freeLessons.json';
import ja from '@/i18n/locales/ja/freeLessons.json';
import de from '@/i18n/locales/de/freeLessons.json';
import es from '@/i18n/locales/es/freeLessons.json';
import fr from '@/i18n/locales/fr/freeLessons.json';
import hi from '@/i18n/locales/hi/freeLessons.json';
import id from '@/i18n/locales/id/freeLessons.json';
import it from '@/i18n/locales/it/freeLessons.json';
import pt from '@/i18n/locales/pt/freeLessons.json';
import ru from '@/i18n/locales/ru/freeLessons.json';
import th from '@/i18n/locales/th/freeLessons.json';
import tr from '@/i18n/locales/tr/freeLessons.json';
import uk from '@/i18n/locales/uk/freeLessons.json';
import vi from '@/i18n/locales/vi/freeLessons.json';
import zhCN from '@/i18n/locales/zh-CN/freeLessons.json';
import zhTW from '@/i18n/locales/zh-TW/freeLessons.json';

/** 서버 화면(제목·설명·구조화 데이터)에서 쓰는 무료 레슨 문구: 언어별 파일, 없으면 영어 */
const STRINGS: Record<string, Pick<typeof en, 'seo' | 'hero'>> = {
  ko,
  en,
  ja,
  de,
  es,
  fr,
  hi,
  id,
  it,
  pt,
  ru,
  th,
  tr,
  uk,
  vi,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
};

export const freeLessonStrings = (locale: string) => STRINGS[locale] ?? en;
