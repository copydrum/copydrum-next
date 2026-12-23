import {
  BOOK_TRANSLATION_LANGUAGES,
  countBookTranslations,
  type Translations,
} from '@/lib/bookTranslations';

interface Props {
  savedTitle: string;
  savedDetail: string | null | undefined;
  titleTranslations: Translations;
  detailTranslations: Translations;
  currentTitle: string;
  currentDetail: string;
}

/** 편집기가 태그만 바꾼 것은 수정으로 보지 않도록 글자만 비교한다 */
const plain = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, '').trim();

export default function BookTranslationStatus({
  savedTitle,
  savedDetail,
  titleTranslations,
  detailTranslations,
  currentTitle,
  currentDetail,
}: Props) {
  const total = BOOK_TRANSLATION_LANGUAGES.length;
  const titleCount = countBookTranslations(titleTranslations);
  const detailCount = countBookTranslations(detailTranslations);
  const outdated =
    (titleCount > 0 && plain(savedTitle) !== plain(currentTitle)) ||
    (detailCount > 0 && plain(savedDetail ?? '') !== plain(currentDetail));

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
      <p>
        다른 언어 번역: 제목 {titleCount}/{total}개, 소개 글 {detailCount}/{total}개
        <span className="ml-2 text-gray-500">번역이 없는 언어에는 영어가 나옵니다.</span>
      </p>
      {outdated && (
        <p className="mt-1 font-medium text-amber-700">
          한국어 글을 고치셨습니다. 다른 언어 번역은 예전 내용 그대로이니 저장한 뒤 번역도 새로 해 주세요.
        </p>
      )}
    </div>
  );
}
