'use client';

import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { openPdf, uploadSheetPdf } from '@/lib/admin/uploadSheetPdf';
import type { PreorderWorkItem } from '@/lib/preorder/workQueue';

interface PreorderWorkQueueProps {
  onCountChange?: (count: number) => void;
}

export async function fetchPreorderWork(): Promise<PreorderWorkItem[]> {
  const response = await fetch('/api/admin/preorder-work', { cache: 'no-store' });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) throw new Error(result?.error || '선주문 목록을 불러오지 못했습니다.');
  return result.items;
}

const formatPaidAt = (value: string) =>
  new Date(value).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

function dueLabel({ daysLeft, dueDate }: PreorderWorkItem) {
  const date = new Date(`${dueDate}T00:00:00Z`).toLocaleDateString('ko-KR', {
    timeZone: 'UTC',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });
  if (daysLeft < 0) return { text: `${-daysLeft}일 지남`, date, className: 'bg-red-600 text-white' };
  if (daysLeft === 0) return { text: '오늘까지', date, className: 'bg-red-100 text-red-700' };
  if (daysLeft === 1) return { text: '내일까지', date, className: 'bg-amber-100 text-amber-800' };
  return { text: `${daysLeft}일 남음`, date, className: 'bg-gray-100 text-gray-700' };
}

/** 관리자 "선주문 작업": 아직 완성하지 않은 선주문 곡을 급한 순서로 보여 주고, 그 자리에서 PDF 를 올려 완성한다 */
export default function PreorderWorkQueue({ onCountChange }: PreorderWorkQueueProps) {
  const [items, setItems] = useState<PreorderWorkItem[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await fetchPreorderWork();
      setItems(next);
      setError('');
      onCountChange?.(next.length);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '선주문 목록을 불러오지 못했습니다.');
    }
  }, [onCountChange]);

  useEffect(() => {
    void load();
  }, [load]);

  const complete = async (item: PreorderWorkItem, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busyId) return;

    setBusyId(item.sheetId);
    try {
      const pdf = await openPdf(file).catch(() => null);
      if (!pdf?.numPages) {
        alert('PDF 파일을 열 수 없습니다. 파일을 확인해 주세요.');
        return;
      }
      const confirmed = confirm(
        `${item.artist} - ${item.title}\n\n파일: ${file.name} (${pdf.numPages}쪽)\n\n이 곡이 맞습니까? 확인을 누르면 주문 ${item.orders.length}건의 고객에게 완성 메일이 바로 나갑니다.`,
      );
      if (!confirmed) return;

      const uploaded = await uploadSheetPdf(file, pdf);
      const response = await fetch(`/api/admin/products/${item.sheetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pdf_url: uploaded.pdfPath,
          page_count: uploaded.pageCount,
          ...(uploaded.previewImageUrl ? { preview_image_url: uploaded.previewImageUrl } : {}),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) throw new Error(result?.error || '완성 처리에 실패했습니다.');
      alert(
        result.message +
          (uploaded.previewImageUrl ? '' : '\n\n미리보기 그림은 만들지 못했습니다. 악보 관리에서 확인해 주세요.'),
      );
    } catch (completeError) {
      alert(`완성 처리 중 오류가 났습니다: ${completeError instanceof Error ? completeError.message : completeError}`);
    } finally {
      setBusyId(null);
      await load();
    }
  };

  const urgent = (items ?? []).filter((item) => item.daysLeft <= 0).length;
  const late = (items ?? []).filter((item) => item.over24h).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 md:text-2xl">선주문 작업</h2>
          <p className="mt-1 break-keep text-sm text-gray-600">
            결제가 끝났고 아직 완성하지 않은 곡입니다. 위에서부터 작업하시면 됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          새로고침
        </button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      {items && (
        <div className="grid grid-cols-3 gap-2 md:max-w-xl md:gap-3">
          {[
            { label: '남은 곡', value: items.length, className: 'text-gray-900' },
            { label: '오늘까지', value: urgent, className: urgent ? 'text-red-600' : 'text-gray-900' },
            { label: '24시간 지남', value: late, className: late ? 'text-amber-600' : 'text-gray-900' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-gray-200 bg-white p-3 md:p-4">
              <p className="text-xs text-gray-500 md:text-sm">{stat.label}</p>
              <p className={`mt-1 text-2xl font-bold ${stat.className}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      {!items && !error && <p className="p-8 text-center text-sm text-gray-500">불러오는 중...</p>}
      {items?.length === 0 && (
        <p className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-600">
          지금 작업할 선주문이 없습니다.
        </p>
      )}

      <ul className="space-y-3">
        {(items ?? []).map((item) => {
          const due = dueLabel(item);
          const busy = busyId === item.sheetId;
          return (
            <li
              key={item.sheetId}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 md:flex-row md:items-center"
            >
              <div className="flex shrink-0 items-center gap-2 md:w-32 md:flex-col md:items-start md:gap-1">
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${due.className}`}>{due.text}</span>
                <span className="text-xs text-gray-500">{due.date}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold text-gray-900">
                  {item.artist} - {item.title}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <span className="font-semibold text-gray-700">주문 {item.orders.length}건</span>
                  <span>첫 결제 {formatPaidAt(item.firstPaidAt)}</span>
                  {item.over24h && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">24시간 지남</span>
                  )}
                  {item.youtubeUrl && (
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      유튜브 열기
                    </a>
                  )}
                </p>
                <details className="mt-1 text-xs text-gray-500">
                  <summary className="cursor-pointer">주문번호 보기</summary>
                  <ul className="mt-1 space-y-0.5">
                    {item.orders.map((order) => (
                      <li key={order.orderNumber}>
                        {order.orderNumber} · {formatPaidAt(order.paidAt)}
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
              <label
                className={`shrink-0 rounded-lg px-4 py-2.5 text-center text-sm font-bold text-white ${
                  busyId ? 'cursor-not-allowed bg-gray-400' : 'cursor-pointer bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {busy ? '처리 중...' : 'PDF 올리고 완성'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  disabled={Boolean(busyId)}
                  onChange={(event) => void complete(item, event)}
                />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
