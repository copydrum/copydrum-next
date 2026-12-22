import { pdfjsLib } from '@/lib/pdfClient';
import { LEGACY_SHEET_BUCKET, SHEET_PDF_BUCKET } from '@/lib/sheetPdf';
import { supabase } from '@/lib/supabase';

/** 미리보기 그림의 아래쪽 60% 를 모자이크로 가린다 */
export const applyMosaicToImageData = (imageData: ImageData, blockSize: number = 15): ImageData => {
  const { data, width, height } = imageData;
  for (let y = Math.floor(height * 0.4); y < height; y += blockSize) {
    for (let x = 0; x < width; x += blockSize) {
      const endY = Math.min(y + blockSize, height);
      const endX = Math.min(x + blockSize, width);
      const sum = [0, 0, 0];
      for (let py = y; py < endY; py++) {
        for (let px = x; px < endX; px++) {
          const index = (py * width + px) * 4;
          for (let c = 0; c < 3; c++) sum[c] += data[index + c];
        }
      }
      const count = (endY - y) * (endX - x);
      const average = sum.map((value) => Math.floor(value / count));
      for (let py = y; py < endY; py++) {
        for (let px = x; px < endX; px++) {
          const index = (py * width + px) * 4;
          for (let c = 0; c < 3; c++) data[index + c] = average[c];
        }
      }
    }
  }
  return imageData;
};

export const openPdf = async (file: File) => pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;

async function uploadPreview(pdf: Awaited<ReturnType<typeof openPdf>>): Promise<string> {
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.0 });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 를 만들 수 없습니다.');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas: null, canvasContext: context, viewport }).promise;
  context.putImageData(applyMosaicToImageData(context.getImageData(0, 0, canvas.width, canvas.height)), 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('미리보기 변환 실패'))), 'image/jpeg', 0.85),
  );
  const path = `previews/preview_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
  const bucket = supabase.storage.from(LEGACY_SHEET_BUCKET);
  const { error } = await bucket.upload(path, blob, { contentType: 'image/jpeg' });
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}

/** 악보 PDF 를 비공개 버킷에 올리고 미리보기 그림을 만든다. 미리보기가 실패해도 PDF 는 올라간다. */
export async function uploadSheetPdf(file: File, pdf: Awaited<ReturnType<typeof openPdf>>) {
  const cleaned = file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9.\-_]/g, '');
  const name = cleaned.length > 2 ? cleaned : `sheet_${Math.random().toString(36).substring(2, 10)}`;
  const path = `pdfs/${Date.now()}_${name}.pdf`;
  const { error } = await supabase.storage
    .from(SHEET_PDF_BUCKET)
    .upload(path, file, { contentType: 'application/pdf', upsert: false });
  if (error) throw error;

  let previewImageUrl = '';
  try {
    previewImageUrl = await uploadPreview(pdf);
  } catch (previewError) {
    console.warn('[uploadSheetPdf] 미리보기 생성 실패:', previewError);
  }
  return { pdfPath: path, pageCount: pdf.numPages, previewImageUrl };
}
