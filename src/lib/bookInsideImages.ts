import { pdfjsLib } from '@/lib/pdfClient';
import { supabase } from '@/lib/supabase';
import { LEGACY_SHEET_BUCKET } from '@/lib/sheetPdf';

/** 상세 화면에 보이는 책속 그림의 너비 */
const OUTPUT_WIDTH = 1100;
/** QR 을 찾을 때 쓰는 너비. 작은 QR 도 읽히도록 크게 그린다 */
const RENDER_WIDTH = OUTPUT_WIDTH * 2;

/** '3, 5-7' 같은 입력을 쪽 번호로 바꾼다 */
export function parsePageNumbers(text: string): number[] {
  const pages: number[] = [];
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    const match = part.match(/^(\d+)(?:[-~](\d+))?$/);
    if (!match) throw new Error(`쪽 번호를 읽지 못했습니다: ${part}`);
    const from = Number(match[1]);
    const to = Number(match[2] ?? match[1]);
    if (from < 1 || to < from || to - from > 20) throw new Error(`쪽 번호를 확인해 주세요: ${part}`);
    for (let page = from; page <= to; page += 1) if (!pages.includes(page)) pages.push(page);
  }
  return pages;
}

/** 구매자만 보는 영상 QR 을 알아볼 수 없게 뭉갠다. 한 쪽에 여러 개 있을 수 있어 조각으로 나눠 찾는다 */
async function hideQrCodes(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const { default: jsQR } = await import('jsqr');
  const size = Math.round(width / 4);
  const step = Math.round(size / 3);
  for (let top = 0; top < height - size / 2; top += step) {
    for (let left = 0; left < width - size / 2; left += step) {
      const w = Math.min(size, width - left);
      const h = Math.min(size, height - top);
      const found = jsQR(ctx.getImageData(left, top, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (!found) continue;
      const { topLeftCorner, topRightCorner, bottomLeftCorner, bottomRightCorner } = found.location;
      const corners = [topLeftCorner, topRightCorner, bottomLeftCorner, bottomRightCorner];
      const x = Math.floor(left + Math.min(...corners.map((c) => c.x)));
      const y = Math.floor(top + Math.min(...corners.map((c) => c.y)));
      const qrWidth = Math.ceil(left + Math.max(...corners.map((c) => c.x))) - x;
      const qrHeight = Math.ceil(top + Math.max(...corners.map((c) => c.y))) - y;
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(x, y, qrWidth, qrHeight);
      ctx.fillStyle = '#6b7280';
      ctx.font = `bold ${Math.round(qrHeight / 3)}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('QR', x + qrWidth / 2, y + qrHeight / 2);
    }
    // 찾는 동안 화면이 멈추지 않게 한다
    await new Promise((resolve) => setTimeout(resolve));
  }
}

function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(76, 29, 149, 0.14)';
  ctx.font = 'bold 92px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const position of [0.33, 0.72]) {
    ctx.save();
    ctx.translate(width / 2, height * position);
    ctx.rotate((-32 * Math.PI) / 180);
    ctx.fillText('COPYDRUM', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('그림을 만들지 못했습니다.');
  return { canvas, ctx };
}

/** PDF 의 고른 쪽들을 그림으로 만들어 올리고 공개 주소를 차례대로 돌려준다 */
export async function uploadBookInsideImages(
  pdfData: ArrayBuffer,
  pages: Array<{ page: number; watermark: boolean }>,
  onProgress: (done: number) => void,
): Promise<string[]> {
  const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise;
  try {
    const tooBig = pages.find(({ page }) => page > pdf.numPages);
    if (tooBig) throw new Error(`이 PDF는 ${pdf.numPages}쪽까지 있습니다. ${tooBig.page}쪽은 없습니다.`);

    const bucket = supabase.storage.from(LEGACY_SHEET_BUCKET);
    const batch = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const urls: string[] = [];
    for (const { page, watermark } of pages) {
      const pdfPage = await pdf.getPage(page);
      const viewport = pdfPage.getViewport({ scale: RENDER_WIDTH / pdfPage.getViewport({ scale: 1 }).width });
      const large = createCanvas(viewport.width, viewport.height);
      await pdfPage.render({ canvas: large.canvas, canvasContext: large.ctx, viewport }).promise;
      await hideQrCodes(large.ctx, large.canvas.width, large.canvas.height);

      const output = createCanvas(OUTPUT_WIDTH, large.canvas.height / 2);
      output.ctx.imageSmoothingQuality = 'high';
      output.ctx.drawImage(large.canvas, 0, 0, output.canvas.width, output.canvas.height);
      if (watermark) drawWatermark(output.ctx, output.canvas.width, output.canvas.height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        output.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('그림을 만들지 못했습니다.'))), 'image/webp', 0.8);
      });
      // 브라우저가 webp 를 못 만들면 png 로 나온다
      const extension = blob.type === 'image/webp' ? 'webp' : 'png';
      const path = `book-pages/${batch}_${page}.${extension}`;
      const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
      if (error) throw error;
      urls.push(bucket.getPublicUrl(path).data.publicUrl);
      onProgress(urls.length);
    }
    return urls;
  } finally {
    void pdf.destroy();
  }
}
