'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';

interface BookGalleryProps {
  title: string;
  cover: string;
  /** 차례·본문 그림 주소 */
  pages: string[];
  /** 크게 보기 창 아래쪽(구매 단추 등) */
  renderFooter: (close: () => void) => ReactNode;
}

const ARROW_CLASS =
  'absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-2xl text-gray-900 shadow-md ring-1 ring-black/5 transition hover:bg-white hover:shadow-lg';

/** 교재·악보집: 표지부터 차례·본문 몇 쪽까지 넘겨 보는 그림 */
export default function BookGallery({ title, cover, pages, renderFooter }: BookGalleryProps) {
  const { t } = useTranslation();
  const slides = [cover, ...pages];
  const [index, setIndex] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  /** 크게 보기에서 한 번 더 눌러 두 배로 키운 상태 */
  const [doubled, setDoubled] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const go = useCallback(
    (next: number) => {
      const target = (next + slides.length) % slides.length;
      setIndex(target);
      const track = trackRef.current;
      // 처음↔끝으로 건너뛸 때는 모든 쪽이 스쳐 지나가지 않게 바로 옮긴다
      if (track) {
        const near = Math.abs(track.scrollLeft / track.clientWidth - target) < 1.5;
        track.scrollTo({ left: target * track.clientWidth, behavior: near ? 'smooth' : 'instant' });
      }
    },
    [slides.length],
  );

  // 손가락으로 밀어 넘기면 멈춘 자리의 쪽 번호로 맞춘다
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIndex(Math.round(track.scrollLeft / track.clientWidth)), 80);
    };
    // 화면 너비가 바뀌어도 보던 쪽에 머문다
    let width = track.clientWidth;
    const observer = new ResizeObserver(() => {
      if (track.clientWidth === width || !width) return;
      const page = Math.round(track.scrollLeft / width);
      width = track.clientWidth;
      track.scrollTo({ left: page * width, behavior: 'instant' });
    });
    track.addEventListener('scroll', onScroll, { passive: true });
    observer.observe(track);
    return () => {
      window.clearTimeout(timer);
      track.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  // 고른 작은 그림이 보이게 줄만 움직인다(페이지는 움직이지 않는다)
  useEffect(() => {
    const row = thumbsRef.current;
    const thumb = row?.children[index] as HTMLElement | undefined;
    if (!row || !thumb) return;
    row.scrollTo({
      left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2,
      top: thumb.offsetTop - (row.clientHeight - thumb.clientHeight) / 2,
      behavior: 'smooth',
    });
  }, [index]);

  useEffect(() => {
    setDoubled(false);
    zoomRef.current?.scrollTo({ top: 0, left: 0 });
  }, [index, enlarged]);

  useEffect(() => {
    if (!enlarged) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEnlarged(false);
      if (event.key === 'ArrowLeft') go(index - 1);
      if (event.key === 'ArrowRight') go(index + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enlarged, go, index]);

  // 크게 보는 동안 뒤 페이지가 움직이지 않게 한다
  useEffect(() => {
    if (!enlarged) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      openerRef.current?.focus({ preventScroll: true });
    };
  }, [enlarged]);

  const open = (event: React.MouseEvent<HTMLElement>) => {
    openerRef.current = event.currentTarget;
    setEnlarged(true);
  };

  const altOf = (i: number) => (i === 0 ? title : `${title} - ${t('sheetDetail.lookInside')} ${i}`);
  // 책속 그림은 이미 알맞은 크기로 만들어 올린 것이라 그대로 받고, 표지는 원본이 몇 MB 인 책이 있어 줄여 받는다
  const isRaw = (i: number) => i > 0 || coverFailed;
  const onCoverError = (i: number) => (i === 0 ? () => setCoverFailed(true) : undefined);

  const arrows = (
    <>
      <button type="button" onClick={() => go(index - 1)} aria-label={t('sheetDetail.previousPage')} className={`${ARROW_CLASS} left-2`}>
        <i className="ri-arrow-left-s-line" />
      </button>
      <button type="button" onClick={() => go(index + 1)} aria-label={t('sheetDetail.nextPage')} className={`${ARROW_CLASS} right-2`}>
        <i className="ri-arrow-right-s-line" />
      </button>
    </>
  );

  return (
    <section aria-label={t('sheetDetail.lookInside')} className="rounded-2xl bg-gray-100 p-3 lg:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
        {/* 큰 그림을 HTML 에서 먼저 보낸다: 작은 그림이 먼저 떴다가 밀려 내려가지 않게 */}
        <div className="relative order-1 min-w-0 flex-1 lg:order-2">
          <div ref={trackRef} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {slides.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={open}
                tabIndex={i === index ? 0 : -1}
                aria-label={`${altOf(i)} - ${t('sheetDetail.enlargePreview')}`}
                className="relative h-[min(100vw,460px)] w-full flex-shrink-0 cursor-zoom-in snap-center snap-always lg:aspect-[210/297] lg:h-auto"
              >
                <Image
                  src={src}
                  alt={altOf(i)}
                  fill
                  sizes="(min-width: 1024px) 460px, 90vw"
                  preload={i === 0}
                  unoptimized={isRaw(i)}
                  onError={onCoverError(i)}
                  className="object-contain drop-shadow-md"
                />
              </button>
            ))}
          </div>
          {arrows}
        </div>

        {/* 작은 그림 (PC 왼쪽 세로, 휴대폰 아래 가로) */}
        <div className="relative order-2 lg:order-1 lg:w-16 lg:flex-shrink-0">
          <div
            ref={thumbsRef}
            className="relative flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:absolute lg:inset-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden"
          >
            {slides.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => go(i)}
                aria-label={`${altOf(i)} (${i + 1} / ${slides.length})`}
                aria-current={i === index}
                className={`relative aspect-[210/297] w-12 flex-shrink-0 overflow-hidden rounded-md bg-white ring-2 transition lg:w-[60px] ${
                  i === index ? 'ring-blue-600' : 'opacity-75 ring-transparent hover:opacity-100'
                }`}
              >
                <Image src={src} alt="" fill sizes="64px" unoptimized={i === 0 && coverFailed} className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={open}
        className="mt-3 flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900"
      >
        <i className="ri-zoom-in-line text-base" />
        {t('sheetDetail.enlargePreview')}
        <span className="ml-1 font-normal tabular-nums text-gray-500">
          {index + 1} / {slides.length}
        </span>
      </button>

      {enlarged && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 lg:p-4" onClick={() => setEnlarged(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('sheetDetail.lookInside')}
            className="flex h-full w-full max-w-4xl flex-col overflow-hidden bg-white lg:h-[94vh] lg:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2.5">
              <h2 className="min-w-0 truncate text-base font-bold text-gray-900">{title}</h2>
              <span className="ml-auto flex-shrink-0 text-sm tabular-nums text-gray-500">
                {index + 1} / {slides.length}
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setEnlarged(false)}
                aria-label={t('sheetDetail.close')}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
              >
                <i className="ri-close-line text-2xl" />
              </button>
            </div>
            <div className="relative min-h-0 flex-1 bg-gray-100">
              <div ref={zoomRef} className="h-full overflow-auto p-2 lg:px-16 lg:py-4">
                <Image
                  key={slides[index]}
                  src={slides[index]}
                  alt={altOf(index)}
                  width={1100}
                  height={1556}
                  sizes="(min-width: 1024px) 768px, 100vw"
                  loading="eager"
                  unoptimized={isRaw(index)}
                  onError={onCoverError(index)}
                  onClick={() => setDoubled((value) => !value)}
                  className={`mx-auto h-auto bg-white shadow ${doubled ? 'w-[200%] max-w-none cursor-zoom-out' : 'w-full cursor-zoom-in'}`}
                />
              </div>
              {arrows}
            </div>
            {renderFooter(() => setEnlarged(false))}
          </div>
        </div>
      )}
    </section>
  );
}
