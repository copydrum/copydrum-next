'use client';

import { useTranslation } from 'react-i18next';
import LocaleLink from '@/components/common/LocaleLink';
import { DRUM_LESSON_BOOKS_PUBLIC_ENABLED, SHEET_BOOKS_PUBLIC_ENABLED } from '@/config/featureFlags';
import type { HomeBook } from '@/lib/home/homeBooks';
import HomeBookCover from './HomeBookCover';

const BUTTON =
  'inline-flex items-center justify-center rounded-[10px] px-4 py-2.5 text-[15px] font-bold transition-colors md:px-6 md:py-3 md:text-base';

/** 첫 화면 맨 위: 책 표지 세 권과 교재·악보집 단추 */
export default function HomeBookHero({ books }: { books: HomeBook[] }) {
  const { t } = useTranslation();

  return (
    <section className="bg-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pb-7 pt-6 sm:px-6 md:min-h-[380px] md:flex-row md:items-center md:justify-between md:gap-8 md:py-10 lg:gap-10 lg:px-8">
        <div className="min-w-0 md:flex-1">
          <h2 className="whitespace-pre-line text-[26px] font-extrabold leading-tight tracking-tight [word-break:keep-all] md:text-3xl md:leading-tight lg:text-[40px]">
            {t('home.books.heroTitle')}
          </h2>
          <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed text-white/80 [word-break:keep-all] md:mt-4 md:text-[17px]">
            {t('home.books.heroDescription')}
          </p>
          <div className="mt-5 flex flex-wrap gap-2 md:mt-6 md:gap-2.5">
            {DRUM_LESSON_BOOKS_PUBLIC_ENABLED && (
              <LocaleLink href="/free-sheets?tab=books" prefetch={false} className={`${BUTTON} bg-white text-ink hover:bg-gray-100`}>
                {t('home.books.lessonButton')}
              </LocaleLink>
            )}
            {SHEET_BOOKS_PUBLIC_ENABLED && (
              <LocaleLink href="/sheet-books" prefetch={false} className={`${BUTTON} border border-white/40 text-white hover:bg-white/10`}>
                {t('home.books.sheetButton')}
              </LocaleLink>
            )}
          </div>
        </div>
        <div className="flex items-end justify-center gap-2.5 md:w-[340px] md:flex-shrink-0 lg:w-[600px] lg:gap-[18px]">
          {books.map((book, index) => (
            <LocaleLink
              key={book.id}
              href={`/drum-sheet/${book.slug}`}
              prefetch={false}
              className={`relative block aspect-[210/297] overflow-hidden rounded-md shadow-[0_14px_34px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-1 ${
                index === 1 ? 'w-[35%]' : 'w-[29%]'
              }`}
            >
              <HomeBookCover
                src={book.cover}
                alt={book.title}
                sizes="(min-width: 1024px) 212px, (min-width: 768px) 120px, 35vw"
                priority
              />
            </LocaleLink>
          ))}
        </div>
      </div>
    </section>
  );
}
