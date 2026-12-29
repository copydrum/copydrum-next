'use client';

import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface SheetPreviewProps {
  title: string;
  preview: string;
  /** 연주 영상이 없는 곡은 빈 글자 */
  videoId: string;
  onEnlarge: () => void;
  onImageError: (event: SyntheticEvent<HTMLImageElement>) => void;
}

/** 곡 악보: 첫 쪽을 크게 보여 주고, 연주 영상이 있으면 그 자리에서 바꿔 본다 */
export default function SheetPreview({ title, preview, videoId, onEnlarge, onImageError }: SheetPreviewProps) {
  const { t } = useTranslation();
  const [showVideo, setShowVideo] = useState(false);
  const previewLabel = t('sheetDetail.sheetMusicPreview');
  const videoLabel = t('sheetDetail.performanceVideo');

  // 휴대폰은 글자 단추(위), PC는 작은 그림(왼쪽)
  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition lg:relative lg:block lg:w-16 lg:overflow-hidden lg:rounded-md lg:p-0 lg:ring-2 ${
      active
        ? 'bg-ink text-white lg:bg-white lg:ring-blue-600'
        : 'bg-white text-gray-700 hover:text-gray-900 lg:opacity-80 lg:ring-transparent lg:hover:opacity-100'
    }`;

  return (
    <section aria-label={previewLabel} className="rounded-2xl bg-gray-100 p-3 lg:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
        {videoId && (
          <div className="flex flex-wrap gap-2 lg:w-16 lg:flex-shrink-0 lg:flex-col lg:flex-nowrap lg:gap-3">
            <button type="button" onClick={() => setShowVideo(false)} aria-pressed={!showVideo} aria-label={previewLabel} title={previewLabel} className={tabClass(!showVideo)}>
              <i className="ri-file-music-line text-base lg:hidden" />
              <span className="lg:hidden">{previewLabel}</span>
              <img src={preview} alt="" className="hidden aspect-[210/297] w-full object-cover object-top lg:block" onError={onImageError} />
            </button>
            <button type="button" onClick={() => setShowVideo(true)} aria-pressed={showVideo} aria-label={videoLabel} title={videoLabel} className={tabClass(showVideo)}>
              <i className="ri-play-circle-fill text-base text-rose-500 lg:hidden" />
              <span className="lg:hidden">{videoLabel}</span>
              <img
                src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`}
                alt=""
                loading="lazy"
                className="hidden aspect-square w-full object-cover lg:block"
              />
              <span className="absolute inset-0 hidden items-center justify-center bg-black/25 lg:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow">
                  <i className="ri-play-fill text-xl" />
                </span>
              </span>
            </button>
          </div>
        )}

        {/* PC 는 악보와 영상을 바꿔도 아래 내용이 오르내리지 않게 같은 크기를 쓴다. 휴대폰은 빈칸이 커서 영상 크기에 맞춘다 */}
        <div className={`relative w-full min-w-0 ${showVideo ? 'lg:aspect-[210/297]' : 'aspect-[210/297]'} ${videoId ? 'lg:flex-1' : 'lg:mx-auto lg:max-w-[440px]'}`}>
          {showVideo ? (
            <div className="flex h-full items-center">
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}`}
                  title={`${title} - ${videoLabel}`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          ) : (
            <button type="button" onClick={onEnlarge} aria-label={`${title} - ${t('sheetDetail.enlargePreview')}`} className="block h-full w-full cursor-zoom-in bg-white shadow-md">
              <img
                src={preview}
                alt={`${title} ${previewLabel}`}
                fetchPriority="high"
                className="h-full w-full object-contain object-top"
                onError={onImageError}
              />
            </button>
          )}
        </div>
      </div>

      <div className={`mt-3 text-center ${showVideo ? 'hidden lg:invisible lg:block' : ''}`}>
        <button type="button" onClick={onEnlarge} className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-gray-900">
          <i className="ri-zoom-in-line text-base" />
          {t('sheetDetail.enlargePreview')}
        </button>
        <p className="mt-1 break-keep text-xs text-gray-500">{t('sheetDetail.fullSheetAfterPurchase')}</p>
      </div>
    </section>
  );
}
