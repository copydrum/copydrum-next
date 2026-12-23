'use client';

import React, { useCallback, useState } from 'react';
import { generateDefaultThumbnail } from '../../lib/defaultThumbnail';

interface VideoSheetImageProps {
  videoId: string | null;
  thumbnailUrl?: string | null;
  previewUrl?: string | null;
  /** 첫 화면에 바로 보이는 카드면 true: 미루지 않고 먼저 받는다 */
  priority?: boolean;
}

/**
 * 드럼솔로·드럼커버 카드 사진.
 * 유튜브 사진(약 30KB) → 등록한 사진(약 130KB) → 악보 미리보기 → 기본 그림 순서로, 안 열리면 다음 것을 쓴다.
 * 유튜브는 없는 사진에 오류 대신 가로 120px 회색 그림을 주므로 크기로도 판단한다.
 */
export default function VideoSheetImage({ videoId, thumbnailUrl, previewUrl, priority = false }: VideoSheetImageProps) {
  const isYouTubeImage = /(ytimg\.com|img\.youtube\.com)\//.test(thumbnailUrl || '');
  const sources = [
    videoId ? { src: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, kind: 'video' } : null,
    thumbnailUrl && !(videoId && isYouTubeImage) ? { src: thumbnailUrl, kind: 'photo' } : null,
    previewUrl ? { src: previewUrl, kind: 'score' } : null,
    { src: generateDefaultThumbnail(1280, 720), kind: 'default' },
  ].filter((source): source is { src: string; kind: string } => Boolean(source));

  const [index, setIndex] = useState(0);
  const current = sources[Math.min(index, sources.length - 1)];
  const next = () => setIndex((i) => Math.min(i + 1, sources.length - 1));
  const isBroken = (img: HTMLImageElement) => current.kind !== 'default' && img.naturalWidth <= 120;

  // 서버에서 그려 온 사진은 화면이 준비되기 전에 이미 실패했을 수 있어, 붙는 순간 한 번 더 확인한다
  const checkLoaded = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.currentSrc && isBroken(img)) next();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current.src],
  );

  return (
    <>
      <img
        key={current.src}
        ref={checkLoaded}
        src={current.src}
        alt=""
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={`aspect-video w-full object-cover transition duration-300 group-hover:brightness-95 ${
          current.kind === 'score' ? 'bg-white object-top' : 'bg-gray-200'
        }`}
        onError={next}
        onLoad={(event) => {
          if (isBroken(event.currentTarget)) next();
        }}
      />
      {/* 사진 속 글자를 가리지 않게 구석에 작게 둔다. 영상이 없어진 곡에는 붙이지 않는다 */}
      {current.kind === 'video' && (
        <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow md:h-8 md:w-8">
          <i className="ri-play-fill text-base md:text-lg" />
        </span>
      )}
    </>
  );
}
