import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import BookInsideFields from './BookInsideFields';
import { LEGACY_SHEET_BUCKET, SHEET_PDF_BUCKET, adminSheetPdfHref } from '@/lib/sheetPdf';

export interface EnglishEdition {
  /** 영어판 PDF 경로 */
  pdf_url_en: string;
  /** 영어판 표지 주소 */
  thumbnail_url_en: string;
  /** 영어판 미리보기 주소 */
  preview_image_url_en: string;
  /** 영어판 책속 그림 주소 */
  inside_images_en: string[];
}

interface EnglishEditionFieldsProps {
  value: EnglishEdition;
  onChange: (updates: Partial<EnglishEdition>) => void;
  /** 올리는 동안 저장 단추를 막을 때 */
  onUploadingChange: (uploading: boolean) => void;
  /** 처음에 미리보기로 만들 쪽 (한국어판과 같은 쪽) */
  defaultPreviewPage: number;
  /** PDF 의 한 쪽으로 모자이크 미리보기를 만들어 올린다 */
  createPreview: (pdf: ArrayBuffer, page: number) => Promise<{ previewImageUrl: string; pageUsed: number }>;
}

const FILE_INPUT_CLASS = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';

/** 교재·악보집 등록과 수정 화면이 함께 쓰는 영어판 PDF·표지·미리보기 칸 */
export default function EnglishEditionFields({
  value,
  onChange,
  onUploadingChange,
  defaultPreviewPage,
  createPreview,
}: EnglishEditionFieldsProps) {
  const [working, setWorking] = useState('');
  const [page, setPage] = useState(Math.max(1, defaultPreviewPage || 1));
  // 올리는 중에 창을 닫고 다른 책을 열어도 그 책에 잘못 들어가지 않게 한다
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = async (label: string, job: () => Promise<Partial<EnglishEdition>>) => {
    setWorking(label);
    onUploadingChange(true);
    try {
      const updates = await job();
      if (mounted.current) onChange(updates);
    } catch (error) {
      if (mounted.current) alert(`${label} 오류: ${error instanceof Error ? error.message : '다시 시도해 주세요.'}`);
    } finally {
      if (mounted.current) {
        setWorking('');
        onUploadingChange(false);
      }
    }
  };

  const makePreview = async (pdf: ArrayBuffer) => {
    const { previewImageUrl, pageUsed } = await createPreview(pdf, page);
    if (!previewImageUrl) throw new Error('미리보기를 만들지 못했습니다.');
    if (mounted.current) setPage(pageUsed);
    return previewImageUrl;
  };

  const uploadPdf = (file: File) =>
    run('영어판 PDF 업로드', async () => {
      const name = file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9\-_]/g, '') || 'book';
      const path = `pdfs/${Date.now()}_${name}_en.pdf`;
      const { error } = await supabase.storage
        .from(SHEET_PDF_BUCKET)
        .upload(path, file, { contentType: 'application/pdf', upsert: false });
      if (error) throw error;
      let preview = '';
      try {
        preview = await makePreview(await file.arrayBuffer());
      } catch (previewError) {
        console.warn('영어판 미리보기 생성 실패:', previewError);
        if (mounted.current) alert('영어판 PDF는 올렸지만 미리보기를 만들지 못했습니다. 아래 단추로 다시 만들어 주세요.');
      }
      return { pdf_url_en: path, preview_image_url_en: preview };
    });

  const rebuildPreview = () =>
    run('영어판 미리보기 만들기', async () => {
      const response = await fetch(adminSheetPdfHref(value.pdf_url_en));
      if (!response.ok) throw new Error(`PDF를 불러오지 못했습니다 (${response.status})`);
      return { preview_image_url_en: await makePreview(await response.arrayBuffer()) };
    });

  const uploadCover = (file: File) =>
    run('영어판 표지 업로드', async () => {
      const extension = file.name.split('.').pop() || 'jpg';
      const path = `covers/cover_en_${Date.now()}_${Math.random().toString(36).substring(7)}.${extension}`;
      const bucket = supabase.storage.from(LEGACY_SHEET_BUCKET);
      const { error } = await bucket.upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });
      if (error) throw error;
      return { thumbnail_url_en: bucket.getPublicUrl(path).data.publicUrl };
    });

  const pickFile = (event: React.ChangeEvent<HTMLInputElement>, upload: (file: File) => Promise<void>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void upload(file);
  };

  const removeButton = (label: string, updates: Partial<EnglishEdition>) => (
    <button type="button" disabled={Boolean(working)} onClick={() => onChange(updates)} className="text-xs text-red-600 underline">
      {label}
    </button>
  );

  return (
    <div className="space-y-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4">
      <div>
        <h4 className="text-sm font-semibold text-gray-900">
          영어판 <span className="text-xs font-normal text-gray-500">(선택)</span>
        </h4>
        <p className="mt-1 text-xs text-gray-600">
          PDF를 올리면 이 책을 산 고객이 한국어판과 영어판을 모두 받습니다. 표지와 미리보기는 한국어를 뺀 모든 사이트에
          보입니다. 비워 두면 한국어판 그림이 보입니다.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">영어판 PDF 파일</label>
        <input
          type="file"
          accept=".pdf"
          disabled={Boolean(working)}
          onChange={(event) => pickFile(event, uploadPdf)}
          className={FILE_INPUT_CLASS}
        />
        {value.pdf_url_en && (
          <p className="mt-1 flex flex-wrap items-center gap-3 text-xs">
            <a href={adminSheetPdfHref(value.pdf_url_en)} target="_blank" rel="noreferrer" className="text-green-700 underline">
              영어판 PDF 확인
            </a>
            {removeButton('영어판 모두 빼기', {
              pdf_url_en: '',
              thumbnail_url_en: '',
              preview_image_url_en: '',
              inside_images_en: [],
            })}
          </p>
        )}
      </div>

      {value.pdf_url_en ? (
        <>
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <label className="mb-1 block text-sm font-medium text-gray-700">영어판 표지 이미지</label>
              <input
                type="file"
                accept="image/*"
                disabled={Boolean(working)}
                onChange={(event) => pickFile(event, uploadCover)}
                className={FILE_INPUT_CLASS}
              />
              {value.thumbnail_url_en
                ? removeButton('영어판 표지 빼기', { thumbnail_url_en: '' })
                : <p className="mt-1 text-xs text-gray-500">지금은 외국어 사이트에도 한국어판 표지가 보입니다.</p>}
            </div>
            {value.thumbnail_url_en && (
              <img src={value.thumbnail_url_en} alt="영어판 표지" className="h-28 w-20 rounded-lg border object-cover shadow-sm" />
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">영어판 미리보기</label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={1}
                value={page}
                onChange={(event) => setPage(Math.max(1, Math.floor(Number(event.target.value)) || 1))}
                className="w-20 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <span className="text-sm text-gray-600">쪽으로</span>
              <button
                type="button"
                disabled={Boolean(working)}
                onClick={() => void rebuildPreview()}
                className="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-sm text-indigo-800 hover:bg-indigo-50 disabled:opacity-60"
              >
                미리보기 다시 만들기
              </button>
              {value.preview_image_url_en && removeButton('영어판 미리보기 빼기', { preview_image_url_en: '' })}
            </div>
            {value.preview_image_url_en ? (
              <img src={value.preview_image_url_en} alt="영어판 미리보기" className="mt-2 max-h-40 rounded border border-gray-200 shadow-sm" />
            ) : (
              <p className="mt-1 text-xs text-gray-500">지금은 외국어 사이트에도 한국어판 미리보기가 보입니다.</p>
            )}
          </div>
          <BookInsideFields
            label="영어판 책속 그림"
            pdfPath={value.pdf_url_en}
            value={value.inside_images_en}
            onChange={(images) => onChange({ inside_images_en: images })}
            onUploadingChange={(uploading) => {
              setWorking(uploading ? '영어판 책속 그림 만들기' : '');
              onUploadingChange(uploading);
            }}
          />
          <p className="text-xs text-gray-500">저장을 눌러야 사이트에 반영됩니다.</p>
        </>
      ) : (
        <p className="text-xs text-gray-500">영어판 표지와 미리보기 칸은 PDF를 올리면 나옵니다.</p>
      )}

      {working && (
        <p className="flex items-center gap-1 text-sm text-indigo-600">
          <i className="ri-loader-4-line animate-spin" /> {working} 중...
        </p>
      )}
    </div>
  );
}
