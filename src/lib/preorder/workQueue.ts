import { addBusinessHours, formatDateToYMD } from '@/utils/businessDays';
import { isDrumSolo, itemCompletionDate, sheetCompletionDate } from './schedule';

/** 결제됐지만 아직 악보가 완성되지 않은 선주문 곡 하나 */
export interface PreorderWorkItem {
  sheetId: string;
  title: string;
  artist: string;
  youtubeUrl: string | null;
  thumbnailUrl: string | null;
  /** 주문한 고객 중 가장 이른 완료 예정일 (YYYY-MM-DD, 한국 시간) */
  dueDate: string;
  /** 오늘부터 예정일까지 남은 날 (음수면 지남) */
  daysLeft: number;
  /** 주말·공휴일을 뺀 24시간이 지났는지 (24시간 안내를 하지 않는 드럼솔로는 항상 false) */
  over24h: boolean;
  firstPaidAt: string;
  orders: { orderNumber: string; paidAt: string }[];
}

const DAY_MS = 86_400_000;

/** order_items 행(악보·주문 포함)을 곡별로 묶어 급한 순서로 돌려준다 */
export function buildPreorderWork(rows: any[], now: Date = new Date()): PreorderWorkItem[] {
  const today = formatDateToYMD(now);
  const songs = new Map<string, { sheet: any; orders: Map<string, any> }>();
  for (const row of rows) {
    if (!row.drum_sheets || !row.orders) continue;
    const song = songs.get(row.drum_sheets.id) ?? { sheet: row.drum_sheets, orders: new Map() };
    song.orders.set(row.orders.id, row.orders);
    songs.set(row.drum_sheets.id, song);
  }

  return [...songs.values()]
    .map(({ sheet, orders }) => {
      const list = [...orders.values()]
        .map((order) => {
          const paidAt: string = order.payment_confirmed_at ?? order.created_at;
          return {
            orderNumber: order.order_number ?? order.id.slice(0, 8),
            paidAt,
            due:
              itemCompletionDate(
                order,
                sheet,
                (order.order_items ?? []).map((item: any) => item.drum_sheets),
              ) ?? formatDateToYMD(sheetCompletionDate(paidAt, sheet)),
          };
        })
        .sort((a, b) => Date.parse(a.paidAt) - Date.parse(b.paidAt));
      const dueDate = list.map((order) => order.due).sort()[0];
      return {
        sheetId: sheet.id,
        title: sheet.title,
        artist: sheet.artist ?? '',
        youtubeUrl: sheet.youtube_url || null,
        thumbnailUrl: sheet.thumbnail_url || null,
        dueDate,
        daysLeft: Math.round((Date.parse(dueDate) - Date.parse(today)) / DAY_MS),
        over24h: !isDrumSolo(sheet) && now.getTime() > addBusinessHours(list[0].paidAt, 24).getTime(),
        firstPaidAt: list[0].paidAt,
        orders: list.map(({ orderNumber, paidAt }) => ({ orderNumber, paidAt })),
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || Date.parse(a.firstPaidAt) - Date.parse(b.firstPaidAt));
}
