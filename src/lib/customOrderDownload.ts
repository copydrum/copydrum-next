/** 주문제작 완성본과 악보집 표지가 들어가는 버킷. 서명 주소로만 연다. */
export const CUSTOM_ORDER_BUCKET = 'custom-orders';

export interface CustomOrderCompletedFile {
  url: string;
  filename: string;
  uploaded_at?: string;
}

interface CompletedFileFields {
  completed_pdf_url: string | null;
  completed_pdf_filename: string | null;
}

interface DownloadLimitFields {
  download_count: number | null;
  max_download_count: number | null;
  download_expires_at: string | null;
}

/** completed_pdf_filename 에 JSON 배열로 저장된 여러 파일 또는 단일 completed_pdf_url 을 목록으로 만든다 */
export function normalizeCompletedFiles(order: CompletedFileFields): CustomOrderCompletedFile[] {
  const encoded = order.completed_pdf_filename?.trim();
  if (encoded && encoded.startsWith('[')) {
    try {
      const parsed = JSON.parse(encoded) as Array<{ url?: string; filename?: string; uploaded_at?: string }>;
      const files = Array.isArray(parsed)
        ? parsed
          .filter((file) => file && typeof file.url === 'string' && file.url.trim())
          .map((file) => ({
            url: file.url as string,
            filename: file.filename || '완성된 악보.pdf',
            uploaded_at: file.uploaded_at,
          }))
        : [];

      if (files.length > 0) {
        return files;
      }
    } catch (error) {
      console.warn('completed_pdf_filename JSON 파싱 실패:', error);
    }
  }

  if (order.completed_pdf_url) {
    return [
      {
        url: order.completed_pdf_url,
        filename: order.completed_pdf_filename || '완성된 악보.pdf',
      },
    ];
  }

  return [];
}

export type CustomOrderDownloadBlock = 'no_file' | 'limit' | 'expired' | null;

export function getCustomOrderDownloadBlock(order: DownloadLimitFields, fileCount: number): CustomOrderDownloadBlock {
  if (fileCount === 0) return 'no_file';

  const limit = order.max_download_count;
  if (typeof limit === 'number' && limit > 0 && (order.download_count ?? 0) >= limit) {
    return 'limit';
  }

  if (order.download_expires_at) {
    const expires = new Date(order.download_expires_at);
    if (Number.isNaN(expires.getTime()) || Date.now() > expires.getTime()) {
      return 'expired';
    }
  }

  return null;
}

/** completed_pdf_url 에 저장된 공개 주소 형식에서 버킷 안의 경로만 꺼낸다. 이 버킷의 파일이 아니면 null. */
export function getCustomOrderFilePath(raw: string | null | undefined): string | null {
  const match = /^https?:\/\/[^/]+\/storage\/v1\/object\/(?:public|sign)\/custom-orders\/([^?#]+)/i.exec(raw?.trim() ?? '');
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/** 관리자 화면에서 완성본을 열 주소 */
export const adminCustomOrderFileHref = (raw: string): string => {
  const path = getCustomOrderFilePath(raw);
  return path ? `/api/admin/custom-order-file?path=${encodeURIComponent(path)}` : raw;
};

/** 악보집 표지를 볼 주소 (주문한 본인과 관리자만 열린다) */
export const customOrderCoverHref = (orderId: string): string =>
  `/api/custom-orders/cover?orderId=${encodeURIComponent(orderId)}`;

const DOWNLOAD_ERROR_KEYS: Record<string, string> = {
  limit: 'customOrders.warnings.downloadLimitExceeded',
  expired: 'customOrders.warnings.downloadPeriodExpired',
  no_file: 'customOrders.detail.noFileAvailable',
  login: 'customOrders.detail.loginRequired',
};

/**
 * 주문제작 완성 파일을 받는다 (브라우저 전용). 본인 주문·횟수·기간 확인과 횟수 증가는 서버가 한다.
 * 서버가 센 새 다운로드 횟수를 돌려준다.
 */
export async function downloadCustomOrderFile(params: {
  orderId: string;
  fileIndex: number;
  t: (key: string) => string;
}): Promise<number> {
  const { orderId, fileIndex, t } = params;
  const response = await fetch('/api/custom-orders/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, fileIndex }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.url) {
    throw new Error(t(DOWNLOAD_ERROR_KEYS[payload?.code] ?? 'customOrders.alerts.downloadFailed'));
  }

  // 서명 주소가 첨부 파일로 응답하므로 화면은 그대로 있고 파일만 저장된다 (휴대폰 포함)
  const link = document.createElement('a');
  link.href = payload.url;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return payload.downloadCount;
}
