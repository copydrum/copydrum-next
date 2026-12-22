/**
 * 영업일 계산 유틸리티
 * 한국 시간(KST) 기준으로 마감 시간과 영업일을 계산
 */

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// dayjs 플러그인 초기화
dayjs.extend(utc);
dayjs.extend(timezone);

// 한국 시간대 상수
const KST_TIMEZONE = 'Asia/Seoul';

/**
 * 주어진 날짜가 주말인지 확인 (한국 시간 기준)
 * @param date - 확인할 날짜 (Date 객체 또는 ISO 문자열)
 * @returns 주말이면 true, 평일이면 false
 */
export function isWeekend(date: Date | string): boolean {
  const kstDate = dayjs(date).tz(KST_TIMEZONE);
  const day = kstDate.day();
  return day === 0 || day === 6; // 일요일(0) 또는 토요일(6)
}

// 평일 공휴일 (한국 시간, YYYY-MM-DD). 해마다 추가한다. 빠져 있으면 그날을 영업일로 센다.
const KR_HOLIDAYS = new Set([
  '2026-12-25',
  '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-05', '2027-05-13',
  '2027-08-16', '2027-09-14', '2027-09-15', '2027-09-16', '2027-10-04', '2027-10-11', '2027-12-27',
]);

const isBusinessDay = (kstDate: dayjs.Dayjs) =>
  kstDate.day() !== 0 && kstDate.day() !== 6 && !KR_HOLIDAYS.has(kstDate.format('YYYY-MM-DD'));

/** 주말·공휴일에는 시계를 멈추고 센 시각 (예: 금요일 17시 + 24시간 = 월요일 17시) */
export function addBusinessHours(from: Date | string, hours: number): Date {
  let current = dayjs(from).tz(KST_TIMEZONE);
  let remainingMs = hours * 3_600_000;
  for (;;) {
    const nextDay = current.add(1, 'day').startOf('day');
    if (isBusinessDay(current)) {
      const untilNextDay = nextDay.valueOf() - current.valueOf();
      if (remainingMs <= untilNextDay) return new Date(current.valueOf() + remainingMs);
      remainingMs -= untilNextDay;
    }
    current = nextDay;
  }
}

/** 선주문 안내 문구의 "영업일 2~3일" 중 늦은 쪽 */
export const PREORDER_BUSINESS_DAYS = 3;

/**
 * 선주문 상품의 예상 완료일: 결제한 다음 날부터 세어 영업일 3일째 (주말·공휴일 제외)
 *
 * @param paymentDate - 결제일 (Date 객체 또는 ISO 문자열)
 * @returns 예상 완료일 (그날 0시, 한국 시간)
 */
export function calculateExpectedCompletionDate(
  paymentDate: Date | string
): Date {
  return calculateNextBusinessDay(paymentDate, PREORDER_BUSINESS_DAYS);
}

/**
 * 결제일 기준으로 다음 영업일을 계산
 * @param paymentDate - 결제일 (Date 객체 또는 ISO 문자열)
 * @param businessDaysToAdd - 추가할 영업일 수 (기본값: 1)
 * @returns 다음 영업일 (Date 객체)
 */
export function calculateNextBusinessDay(
  paymentDate: Date | string,
  businessDaysToAdd: number = 1
): Date {
  const kstDate = dayjs(paymentDate).tz(KST_TIMEZONE).startOf('day');
  let currentDate = kstDate;
  let daysAdded = 0;
  
  while (daysAdded < businessDaysToAdd) {
    currentDate = currentDate.add(1, 'day');
    
    // 주말·공휴일이 아니면 영업일로 카운트
    if (isBusinessDay(currentDate)) {
      daysAdded++;
    }
  }
  
  return currentDate.toDate();
}

/**
 * 날짜를 한국 시간 기준 YYYY-MM-DD 로 변환
 * (서버는 UTC 라서 getDate() 를 쓰면 한국 0시가 전날로 나온다)
 */
export function formatDateToYMD(date: Date): string {
  return dayjs(date).tz(KST_TIMEZONE).format('YYYY-MM-DD');
}

/**
 * 완료 예정일 표시. DB 에는 UTC 자정('2026-12-28T00:00:00+00:00')으로 들어 있어, 그대로 바꾸면
 * 미국처럼 UTC 보다 늦은 곳에서 하루 전으로 보인다. 시각을 떼고 날짜만 쓴다.
 */
export function formatDueDate(date: string | null | undefined): string {
  return date ? formatDateToKorean(`${date.slice(0, 10)}T00:00:00`) : '';
}

/**
 * 날짜를 YYYY. M. D 형식의 문자열로 변환 (한국어 형식)
 * @param date - 변환할 날짜 (Date 객체, ISO 문자열, 또는 null/undefined)
 * @returns YYYY. M. D 형식의 문자열, null이면 빈 문자열 반환
 */
export function formatDateToKorean(date: Date | string | null | undefined): string {
  // null 또는 undefined 체크
  if (!date) {
    return '';
  }

  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    
    // 유효한 날짜인지 확인
    if (isNaN(d.getTime())) {
      console.warn('[formatDateToKorean] 유효하지 않은 날짜:', date);
      return '';
    }

    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    return `${year}. ${month}. ${day}`;
  } catch (error) {
    console.error('[formatDateToKorean] 날짜 포맷팅 오류:', error, '입력값:', date);
    return '';
  }
}
