'use client';

import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import LocaleLink from '@/components/common/LocaleLink';
import SalePrice from '@/components/event-sale/SalePrice';
import { DRUM_LESSON_BOOKS_PUBLIC_ENABLED, SHEET_BOOKS_PUBLIC_ENABLED } from '@/config/featureFlags';
import type { EventDiscountSheet } from '@/lib/eventDiscountRules';
import { HOME_SHEET_BOOK_COUNT, type HomeBook, type HomeBooks } from '@/lib/home/homeBooks';
import { SHEET_BOOK_GENRE_I18N_KEYS, SHEET_BOOK_GENRE_NAMES } from '@/lib/sheetBookCategories';
import HomeBookCover from './HomeBookCover';

type GetEvent = (sheetId: string) => EventDiscountSheet | null;

const ALL = 'all';

function BookCard({ book, getEvent }: { book: HomeBook; getEvent: GetEvent }) {
  const { t, i18n } = useTranslation();
  const isKorean = i18n.language === 'ko';

  return (
    <LocaleLink
      href={`/drum-sheet/${book.slug}`}
      prefetch={false}
      className="group block w-[38%] flex-shrink-0 snap-start sm:w-[28%] md:w-auto"
    >
      <div className="relative aspect-[210/297] overflow-hidden rounded-[10px] bg-gray-100 ring-1 ring-black/5 transition-shadow group-hover:shadow-lg">
        <HomeBookCover src={book.cover} alt="" sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 38vw" />
      </div>
      <h4 className="mt-2.5 line-clamp-3 text-sm font-bold leading-snug text-gray-900 [word-break:keep-all] [overflow-wrap:anywhere] group-hover:text-blue-700 md:mt-3 md:text-base md:leading-snug">
        {book.title}
      </h4>
      {book.pageCount ? (
        <p className="mt-0.5 text-xs text-gray-500 md:text-[13px]">{t('home.books.pages', { pages: book.pageCount })}</p>
      ) : null}
      {!isKorean && book.hasEnglish && (
        <p className="mt-0.5 text-xs font-semibold text-blue-700 md:text-[13px]">{t('home.books.bothEditions')}</p>
      )}
      <div className="mt-1">
        {book.price === 0 ? (
          <span className="text-[15px] font-extrabold text-gray-900 md:text-[17px]">{t('freeSheets.price.free')}</span>
        ) : (
          <SalePrice
            price={book.price}
            event={getEvent(book.id)}
            size="sm"
            regularClassName="text-[15px] font-extrabold text-gray-900 md:text-[17px]"
          />
        )}
      </div>
    </LocaleLink>
  );
}

function Shelf({
  title,
  href,
  tabs,
  children,
}: {
  title: string;
  href: string;
  tabs?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <section className="pb-2 pt-7 md:pb-4 md:pt-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-end justify-between gap-3">
          <h3 className="min-w-0 text-2xl font-bold text-gray-900 md:text-3xl">{title}</h3>
          <LocaleLink
            href={href}
            prefetch={false}
            aria-label={`${title} ${t('home.books.viewAll')}`}
            className="flex-shrink-0 whitespace-nowrap py-1 text-[13px] font-semibold text-blue-700 hover:underline md:text-[15px]"
          >
            {t('home.books.viewAll')} <span aria-hidden="true">›</span>
          </LocaleLink>
        </div>
        {/* 종이책으로 오해하지 않도록 PDF 다운로드 상품임을 알린다 */}
        <p className="mb-3.5 mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold leading-5 text-blue-700 [word-break:keep-all] md:mb-5 md:text-[15px]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 flex-shrink-0"
          >
            <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
          </svg>
          <span>{t('home.books.pdfNotice')}</span>
        </p>
        {tabs}
        <div
          className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-5 md:gap-x-4 lg:gap-x-[22px] md:gap-y-7 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
      </div>
    </section>
  );
}

/** 첫 화면의 드럼레슨 교재 칸과 악보집 칸 */
export default function HomeBookShelves({ books, getEvent }: { books: HomeBooks; getEvent: GetEvent }) {
  const { t, i18n } = useTranslation();
  const [genre, setGenre] = useState<string>(ALL);

  // 외국어 사이트에서는 가요(K-POP)를 해외 장르 뒤에 둔다
  const genres = SHEET_BOOK_GENRE_NAMES.filter((name) => books.sheetBooks.some((book) => book.genres.includes(name)));
  const orderedGenres =
    i18n.language === 'ko' || !genres.includes('가요')
      ? genres
      : (() => {
          const others = genres.filter((name) => name !== '가요' && name !== '드럼솔로' && name !== '드럼커버');
          return [...others, '가요' as const, ...genres.filter((name) => name === '드럼솔로' || name === '드럼커버')];
        })();
  const visibleSheetBooks = books.sheetBooks
    .filter((book) => genre === ALL || book.genres.includes(genre))
    .slice(0, HOME_SHEET_BOOK_COUNT);

  const genreLabel = (name: (typeof SHEET_BOOK_GENRE_NAMES)[number]) =>
    i18n.language === 'ko' ? name : t(`categoriesPage.categories.${SHEET_BOOK_GENRE_I18N_KEYS[name]}`);

  return (
    <>
      {DRUM_LESSON_BOOKS_PUBLIC_ENABLED && books.lessonBooks.length > 0 && (
        <Shelf
          title={t('home.freeLessonTitle')}
          href="/free-sheets?tab=books"
        >
          {books.lessonBooks.map((book) => (
            <BookCard key={book.id} book={book} getEvent={getEvent} />
          ))}
        </Shelf>
      )}
      {SHEET_BOOKS_PUBLIC_ENABLED && books.sheetBooks.length > 0 && (
        <Shelf
          title={t('sheetBooks.title')}
          href="/sheet-books"
          tabs={
            <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:mb-5 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
              {[{ id: ALL, label: t('home.all') }, ...orderedGenres.map((name) => ({ id: name, label: genreLabel(name) }))].map(
                (tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={genre === tab.id}
                    onClick={() => setGenre(tab.id)}
                    className={`flex-shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                      genre === tab.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ),
              )}
            </div>
          }
        >
          {visibleSheetBooks.map((book) => (
            <BookCard key={book.id} book={book} getEvent={getEvent} />
          ))}
        </Shelf>
      )}
    </>
  );
}
