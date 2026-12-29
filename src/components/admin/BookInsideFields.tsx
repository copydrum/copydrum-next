import { useEffect, useRef, useState } from 'react';
import { adminSheetPdfHref } from '@/lib/sheetPdf';
import { parsePageNumbers, uploadBookInsideImages } from '@/lib/bookInsideImages';

interface BookInsideFieldsProps {
  label: string;
  /** 그림을 뽑을 PDF 경로 */
  pdfPath: string;
  value: string[];
  onChange: (images: string[]) => void;
  /** 만드는 동안 저장 단추를 막을 때 */
  onUploadingChange: (uploading: boolean) => void;
}

const INPUT_CLASS = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';

/** 상세 화면에서 앞표지 뒤에 넘겨 보는 책속 그림(뒤표지·차례·레슨·악보)을 PDF 에서 골라 만드는 칸 */
export default function BookInsideFields({ label, pdfPath, value, onChange, onUploadingChange }: BookInsideFieldsProps) {
  const [frontPages, setFrontPages] = useState('');
  const [bodyPages, setBodyPages] = useState('');
  const [progress, setProgress] = useState('');
  // 만드는 중에 창을 닫고 다른 책을 열어도 그 책에 잘못 들어가지 않게 한다
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const make = async () => {
    try {
      const pages = [
        ...parsePageNumbers(frontPages).map((page) => ({ page, watermark: false })),
        ...parsePageNumbers(bodyPages).map((page) => ({ page, watermark: true })),
      ];
      if (pages.length === 0) throw new Error('보여 줄 쪽 번호를 넣어 주세요.');
      if (pages.length > 12) throw new Error('한 번에 12쪽까지 만들 수 있습니다.');
      onUploadingChange(true);
      setProgress('PDF 불러오는 중...');
      const response = await fetch(adminSheetPdfHref(pdfPath));
      if (!response.ok) throw new Error(`PDF를 불러오지 못했습니다 (${response.status})`);
      const images = await uploadBookInsideImages(await response.arrayBuffer(), pages, (done) => {
        if (mounted.current) setProgress(`그림 만드는 중... ${done} / ${pages.length}`);
      });
      if (mounted.current) onChange(images);
    } catch (error) {
      if (mounted.current) alert(`책속 그림 오류: ${error instanceof Error ? error.message : '다시 시도해 주세요.'}`);
    } finally {
      if (mounted.current) {
        setProgress('');
        onUploadingChange(false);
      }
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <h4 className="text-sm font-semibold text-gray-900">
        {label} <span className="text-xs font-normal text-gray-500">(선택)</span>
      </h4>
      <p className="mt-1 text-xs text-gray-600">
        상세 화면에서 앞표지 다음에 넘겨 보는 그림입니다. 적은 순서대로 나오니 뒤표지 → 차례 → 곡 레슨 → 악보 순서로
        넣어 주세요. 비워 두면 예전처럼 미리보기 한 장만 보입니다. 영상 QR은 저절로 가려집니다.
      </p>
      {pdfPath ? (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-gray-700">
              뒤표지·차례 쪽 번호 (뒤표지 먼저)
              <input value={frontPages} onChange={(event) => setFrontPages(event.target.value)} placeholder="예: 94, 3" className={INPUT_CLASS} />
            </label>
            <label className="text-xs font-medium text-gray-700">
              레슨·악보 쪽 번호 (COPYDRUM 글자가 흐리게 들어갑니다)
              <input value={bodyPages} onChange={(event) => setBodyPages(event.target.value)} placeholder="예: 4-5, 24-25, 90-91" className={INPUT_CLASS} />
            </label>
          </div>
          <button
            type="button"
            disabled={Boolean(progress)}
            onClick={() => void make()}
            className="mt-3 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-sm text-indigo-800 hover:bg-indigo-50 disabled:opacity-60"
          >
            {progress || (value.length > 0 ? '이 쪽들로 다시 만들기' : '그림 만들기')}
          </button>
        </>
      ) : (
        <p className="mt-2 text-xs text-gray-500">PDF를 먼저 올려 주세요.</p>
      )}
      {value.length > 0 && (
        <>
          <ul className="mt-3 flex flex-wrap gap-3">
            {value.map((src, index) => (
              <li key={src} className="text-center">
                <a href={src} target="_blank" rel="noreferrer">
                  <img src={src} alt={`책속 그림 ${index + 1}`} className="h-28 rounded border border-gray-200 shadow-sm" />
                </a>
                <button
                  type="button"
                  disabled={Boolean(progress)}
                  onClick={() => onChange(value.filter((image) => image !== src))}
                  className="mt-1 text-xs text-red-600 underline"
                >
                  빼기
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">저장을 눌러야 사이트에 반영됩니다. PDF를 새로 올리면 그림도 다시 만들어 주세요.</p>
        </>
      )}
    </div>
  );
}
