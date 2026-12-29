'use client';

import { useState } from 'react';
import Image from 'next/image';

interface HomeBookCoverProps {
  src: string | null;
  alt: string;
  /** 화면에서 차지하는 너비. 표지 원본이 몇 MB 인 책이 있어 이 크기에 맞춰 줄여 받는다 */
  sizes: string;
  priority?: boolean;
}

/** 책 표지. 부모가 크기와 비율(A4)을 정한다 */
export default function HomeBookCover({ src, alt, sizes, priority = false }: HomeBookCoverProps) {
  // 줄이기에 실패하면 원본, 그것도 안 되면 제목만 보여 준다
  const [failures, setFailures] = useState(0);

  if (!src || failures > 1) {
    return (
      <span className="absolute inset-0 flex items-center justify-center bg-gray-200 p-3 text-center text-sm font-bold text-gray-700">
        {alt}
      </span>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={priority}
      unoptimized={failures === 1}
      onError={() => setFailures((count) => count + 1)}
      className="object-cover"
    />
  );
}
