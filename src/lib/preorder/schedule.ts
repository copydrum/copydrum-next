import { calculateNextBusinessDay, formatDateToYMD } from '@/utils/businessDays';

/** 드럼솔로는 채보가 어려워 제작 기간을 길게 잡는다 (대표 카테고리 기준) */
export const DRUM_SOLO_CATEGORY_ID = '35f01523-d502-4b88-a195-bbafc8181fc4';

/** 안내 문구의 "영업일 2~3일" / "영업일 7~10일" 중 늦은 쪽 */
const BUSINESS_DAYS = 3;
const DRUM_SOLO_BUSINESS_DAYS = 10;

interface ScheduleSheet {
  category_id?: string | null;
  sales_type?: string | null;
}

export const isDrumSolo = (sheet: ScheduleSheet | null | undefined) => sheet?.category_id === DRUM_SOLO_CATEGORY_ID;

/** 곡 하나의 완료 예정일: 결제한 다음 날부터 세어 영업일 3일째, 드럼솔로는 10일째 (그날 0시, 한국 시간) */
export const sheetCompletionDate = (paidAt: Date | string, sheet: ScheduleSheet | null | undefined): Date =>
  calculateNextBusinessDay(paidAt, isDrumSolo(sheet) ? DRUM_SOLO_BUSINESS_DAYS : BUSINESS_DAYS);

/** 주문에 저장하는 예정일: 구매 후 제작 곡 중 가장 늦은 날 (YYYY-MM-DD). 제작할 곡이 없으면 null */
export function orderCompletionDate(paidAt: Date | string, sheets: ScheduleSheet[]): string | null {
  const dates = sheets
    .filter((sheet) => sheet.sales_type === 'PREORDER')
    .map((sheet) => formatDateToYMD(sheetCompletionDate(paidAt, sheet)));
  return dates.sort().at(-1) ?? null;
}

/**
 * 고객·관리자에게 보여 주는 곡별 예정일 (YYYY-MM-DD).
 * 주문에는 늦은 날짜 하나만 있으므로, 드럼솔로와 함께 산 다른 곡은 자기 기간과 주문 예정일 중 이른 쪽을 쓴다.
 */
export function itemCompletionDate(
  order: { expected_completion_date?: string | null; payment_confirmed_at?: string | null },
  sheet: ScheduleSheet | null | undefined,
  orderSheets: (ScheduleSheet | null | undefined)[],
): string | null {
  const orderDate = String(order.expected_completion_date ?? '').slice(0, 10) || null;
  if (!orderDate || !order.payment_confirmed_at || isDrumSolo(sheet) || !orderSheets.some(isDrumSolo)) return orderDate;
  const own = formatDateToYMD(sheetCompletionDate(order.payment_confirmed_at, sheet));
  return own < orderDate ? own : orderDate;
}
