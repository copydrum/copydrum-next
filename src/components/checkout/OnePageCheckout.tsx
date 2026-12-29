'use client';

import { useState, useEffect, useCallback, useRef, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency, getSiteCurrency, convertFromKrw } from '@/lib/currency';
import { supabase } from '@/lib/supabase';
import { calcEarnPoints, POINT_EARN_RATE } from '@/lib/points/config';
import { useMembership } from '@/hooks/useMembership';
import { ratePercent } from '@/lib/membership';
import CardPaymentButton from './CardPaymentButton';
import PayPalPaymentButton from './PayPalPaymentButton';
import LemonSqueezyButton from './LemonSqueezyButton';
import KakaoPayButton from './KakaoPayButton';
import CashPaymentForm from './CashPaymentForm';
import PreorderConsentDialog from './PreorderConsentDialog';
import { ensureCheckoutOrder } from './ensureCheckoutOrder';
import { openCashChargeModal } from '@/lib/cashChargeModal';
import { formatRewardPoints, formatWalletAmount } from '@/lib/wallet/display';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CheckoutItem {
  id: string;
  sheet_id: string;   // drum_sheets.id (실제 악보 ID)
  title: string;
  /** 화면에만 쓰는 제목 (교재·악보집의 언어별 제목). 결제에는 title 을 쓴다 */
  display_title?: string;
  artist?: string;
  price: number;
  /** 특가 적용 시 정가 (표시용) */
  original_price?: number;
  thumbnail_url?: string | null;
  quantity?: number;
  category_id?: string | null;
  sales_type?: 'INSTANT' | 'PREORDER';
}

export interface OnePageCheckoutProps {
  items: CheckoutItem[];
  orderId: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  /** 보유 캐쉬 (profiles.credits) */
  userCash?: number;
  /** 충전 후 돌아온 경우 캐쉬 결제를 펼쳐 둔다 */
  openCashPayment?: boolean;
  onPaymentSuccess: (method: string, paymentId?: string, dbOrderId?: string) => void;
  onPaymentError?: (error: Error) => void;
  onRemoveItem?: (itemId: string) => void;
  onClearAll?: () => void;
  /** 상품 목록 위에 표시할 안내 영역 (예: 이미 구매한 악보 제외 안내) */
  notice?: ReactNode;
}

export default function OnePageCheckout({
  items,
  orderId,
  userId,
  userEmail,
  userName,
  userCash = 0,
  openCashPayment = false,
  onPaymentSuccess,
  onPaymentError,
  onRemoveItem,
  onClearAll,
  notice,
}: OnePageCheckoutProps) {
  const { t, i18n } = useTranslation();
  const [processing, setProcessing] = useState(false);
  const preorderItems = items.filter((item) => item.sales_type === 'PREORDER');
  const hasPreorder = preorderItems.length > 0;
  const [preorderAgreed, setPreorderAgreed] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const needsPreorderConsent = hasPreorder && !preorderAgreed;
  // prepareOrder 가 바뀌면 PayPal 버튼이 다시 그려지므로 동의 여부는 ref 로 읽는다
  const preorderAgreedRef = useRef(false);
  const preparedOrderIdRef = useRef<string | null>(null);
  const pendingPayButtonRef = useRef<HTMLButtonElement | null>(null);
  const [showCashForm, setShowCashForm] = useState(openCashPayment);
  const [cashBalance, setCashBalance] = useState(userCash);
  const [chargingShortfall, setChargingShortfall] = useState(false);
  const [autoPayCash, setAutoPayCash] = useState(false);
  // 이 주문에 쓸 수 있는 포인트 (보유 포인트 + 이 주문에 이미 적용된 포인트)
  const [pointBalance, setPointBalance] = useState(0);
  const [pointsInput, setPointsInput] = useState(0);
  const [payingWithPoints, setPayingWithPoints] = useState(false);
  // 통화 계산
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'copydrum.com';
  const currency = getSiteCurrency(hostname, i18n.language);

  // ⚠️ [결제수단 분기 기준] 화면 언어(i18n.language)가 아니라 "주문 통화"를 단일 기준으로 사용한다.
  //    - i18n.language 하나만 보면, 결제 페이지에서 언어가 잠깐 흔들릴 때
  //      (쿠키/경로 불일치 등) 한국 손님에게 PayPal만 뜨거나 그 반대 현상이 발생할 수 있다.
  //    - 통화는 getSiteCurrency로 일관되게 계산되므로, KRW면 한국 결제수단(KG이니시스/카카오페이/포인트),
  //      그 외 통화면 PayPal로 안정적으로 분기한다.
  const isKoreanCheckout = currency === 'KRW';

  // 총액 계산
  const totalAmount = items.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
  const convertedAmount = convertFromKrw(totalAmount, currency, i18n.language);
  const formattedTotal = formatCurrency(convertedAmount, currency);
  const locale = i18n.language;

  useEffect(() => {
    setCashBalance(userCash);
  }, [userCash]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    (async () => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('points')
        .eq('id', userId)
        .maybeSingle();

      let applied = 0;
      if (UUID_PATTERN.test(orderId)) {
        const { data: order } = await supabase
          .from('orders')
          .select('points_used, status')
          .eq('id', orderId)
          .maybeSingle();
        if (order?.status === 'pending') applied = Number(order.points_used) || 0;
      }

      if (!cancelled) {
        setPointBalance((Number(profile?.points) || 0) + applied);
        setPointsInput(applied);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, orderId]);

  // 포인트 먼저 차감, 남은 금액을 결제수단으로
  const maxUsablePoints = Math.min(pointBalance, totalAmount);
  const pointsToUse = Math.min(Math.max(0, Math.floor(pointsInput) || 0), maxUsablePoints);
  const payableAmount = totalAmount - pointsToUse;
  const coveredByPoints = totalAmount > 0 && payableAmount === 0;
  const { membership } = useMembership(userId);
  const earnPreview = calcEarnPoints(payableAmount, membership?.earn_rate ?? POINT_EARN_RATE);
  const remainingToNextTier = membership?.next_tier ? membership.remaining : null;
  const upgradesWithThisOrder = remainingToNextTier !== null && payableAmount >= remainingToNextTier;
  const formattedPayable = formatCurrency(convertFromKrw(payableAmount, currency, i18n.language), currency);
  const cashNotice =
    openCashPayment && cashBalance >= payableAmount && payableAmount > 0 ? t('checkout.cashPay.chargedReady') : undefined;

  /** 선주문 동의 시각을 주문에 남긴다. 기록에 실패해도 결제는 막지 않는다. */
  const recordPreorderConsent = useCallback(
    async (dbOrderId: string) => {
      try {
        const response = await fetch(`/api/orders/${dbOrderId}/preorder-consent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locale: i18n.language }),
        });
        if (!response.ok) console.error('[checkout] 선주문 동의 기록 실패:', response.status);
      } catch (error) {
        console.error('[checkout] 선주문 동의 기록 실패:', error);
      }
    },
    [i18n.language],
  );

  /** 선주문 곡이 있으면 결제 버튼이 눌리기 전에 가로채 확인창을 먼저 띄운다 */
  const askPreorderConsent = (event: MouseEvent<HTMLElement>) => {
    if (!needsPreorderConsent) return;
    const button = (event.target as HTMLElement).closest('button');
    if (!button || button.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    pendingPayButtonRef.current = button;
    setConsentOpen(true);
  };

  const closePreorderConsent = useCallback(() => {
    pendingPayButtonRef.current = null;
    setConsentOpen(false);
  }, []);

  const agreePreorder = () => {
    preorderAgreedRef.current = true;
    setPreorderAgreed(true);
    setConsentOpen(false);
    // PayPal 은 버튼을 그릴 때 이미 주문을 만들어 두므로 여기서 기록한다
    if (preparedOrderIdRef.current) void recordPreorderConsent(preparedOrderIdRef.current);
  };

  // 동의하면 처음에 누른 결제 버튼을 이어서 누른다 (PayPal 은 결제사 버튼이라 고객이 직접 누른다)
  useEffect(() => {
    if (!preorderAgreed) return;
    const button = pendingPayButtonRef.current;
    pendingPayButtonRef.current = null;
    button?.click();
  }, [preorderAgreed]);

  /** 결제 직전 주문에 포인트를 적용하고, PG/캐쉬로 결제할 금액을 돌려준다 */
  const prepareOrder = useCallback(
    async (dbOrderId: string): Promise<number> => {
      preparedOrderIdRef.current = dbOrderId;
      if (preorderAgreedRef.current) await recordPreorderConsent(dbOrderId);
      // 보유 포인트가 0이어도 생략하지 않는다: 재사용된 주문에 이전 시도의 포인트가 묶여 있으면
      // 주문의 결제 금액과 PG 요청 금액이 달라져 결제 확인이 거부된다.
      const response = await fetch(`/api/orders/${dbOrderId}/points`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: pointsToUse }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error === 'INSUFFICIENT_POINTS'
            ? t('checkout.rewardPoints.insufficient')
            : t('checkout.rewardPoints.applyFailed'),
        );
      }
      return Number(result.payable);
    },
    [pointsToUse, t, recordPreorderConsent],
  );

  const handlePaymentStart = () => {
    setProcessing(true);
  };

  const handlePaymentComplete = (method: string, paymentId?: string, dbOrderId?: string) => {
    setProcessing(false);
    onPaymentSuccess(method, paymentId, dbOrderId);
  };

  const handlePaymentFailed = (error: Error) => {
    setProcessing(false);
    onPaymentError?.(error);
    alert(t('checkout.paymentError') + ': ' + error.message);
  };

  const checkoutOrderItems = items.map((item) => ({ sheet_id: item.sheet_id, title: item.title, price: item.price }));

  /** 부족한 캐쉬를 충전한 뒤 이 주문을 캐쉬로 결제한다 */
  const handleChargeShortfall = async () => {
    if (chargingShortfall) return;
    setChargingShortfall(true);
    try {
      const { orderId: dbOrderId, alreadyPaid } = await ensureCheckoutOrder({
        orderId,
        userId,
        amount: totalAmount,
        paymentMethod: 'points',
        items: checkoutOrderItems,
      });
      if (alreadyPaid) {
        handlePaymentComplete('points', undefined, dbOrderId);
        return;
      }
      const payable = await prepareOrder(dbOrderId);
      openCashChargeModal({
        shortfall: Math.max(0, payable - cashBalance),
        returnTo: `/payments/${dbOrderId}?pay=cash`,
        closeOnCharged: true,
        onCharged: (balance) => {
          setCashBalance(balance);
          setAutoPayCash(true);
        },
      });
    } catch (error) {
      handlePaymentFailed(error as Error);
    } finally {
      setChargingShortfall(false);
    }
  };

  const handlePayWithPoints = async () => {
    if (payingWithPoints) return;
    setPayingWithPoints(true);
    handlePaymentStart();

    try {
      const { orderId: dbOrderId, alreadyPaid } = await ensureCheckoutOrder({
        orderId,
        userId,
        amount: totalAmount,
        paymentMethod: 'reward_points',
        items: items.map((item) => ({ sheet_id: item.sheet_id, title: item.title, price: item.price })),
      });

      if (!alreadyPaid) {
        const payable = await prepareOrder(dbOrderId);
        if (payable !== 0) {
          throw new Error(t('checkout.rewardPoints.applyFailed'));
        }
        const response = await fetch('/api/payments/reward-points/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: dbOrderId }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result?.success) {
          throw new Error(result?.error || t('checkout.rewardPoints.applyFailed'));
        }
      }

      handlePaymentComplete('reward_points', undefined, dbOrderId);
    } catch (error) {
      setPayingWithPoints(false);
      handlePaymentFailed(error as Error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">{t('checkout.title')}</h1>

        {notice && <div className="mb-6">{notice}</div>}

        {/* PC: 2-column, Mobile: 1-column */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 왼쪽: 상품 리스트 (PC), 상단 (모바일) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              {/* 헤더 */}
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-800">{t('checkout.orderSummary')}</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {items.length} {t('checkout.items')}
                  </p>
                </div>
                {onClearAll && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    disabled={processing}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <i className="ri-delete-bin-line"></i>
                    <span>{t('checkout.clearAll')}</span>
                  </button>
                )}
              </div>

              {/* 상품 목록 */}
              <div className="p-6 space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-start gap-4 pb-4 border-b last:border-b-0">
                    {/* 썸네일 */}
                    <div className="w-20 h-20 flex-shrink-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg overflow-hidden">
                      {item.thumbnail_url ? (
                        <img
                          src={item.thumbnail_url}
                          alt={item.display_title ?? item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <i className="ri-music-2-line text-2xl text-white"></i>
                        </div>
                      )}
                    </div>

                    {/* 상품 정보 */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{item.display_title ?? item.title}</h3>
                      {item.artist && (
                        <p className="text-sm text-gray-600 mt-1">{item.artist}</p>
                      )}
                      {item.quantity && item.quantity > 1 && (
                        <p className="text-sm text-gray-500 mt-1">Qty: {item.quantity}</p>
                      )}
                    </div>

                    {/* 가격 + 삭제 */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="text-right">
                        {item.original_price && item.original_price > item.price && (
                          <p className="text-xs text-gray-400">
                            <span className="mr-1 rounded bg-red-50 px-1 py-px font-semibold text-red-600">
                              {t('eventSale.badge.sale')}
                            </span>
                            <span className="line-through">
                              {formatCurrency(convertFromKrw(item.original_price * (item.quantity || 1), currency, i18n.language), currency)}
                            </span>
                          </p>
                        )}
                        <p className={`font-bold ${item.original_price && item.original_price > item.price ? 'text-red-600' : 'text-gray-900'}`}>
                          {formatCurrency(convertFromKrw(item.price * (item.quantity || 1), currency, i18n.language), currency)}
                        </p>
                      </div>
                      {onRemoveItem && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          disabled={processing}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={t('checkout.removeItem', 'Remove')}
                        >
                          <i className="ri-close-line text-lg"></i>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {/* 총액 */}
                <div className="pt-4 mt-4 border-t-2 border-gray-300">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-900">{t('checkout.total')}</span>
                    <span className="text-2xl font-bold text-blue-600">{formattedTotal}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 오른쪽: 결제 수단 (PC), 하단 (모바일) */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden sticky top-4">
              {/* 헤더 + 총액 */}
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-800">{t('checkout.paymentMethod')}</h2>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-gray-600">{t('checkout.total')}</span>
                  <span className={pointsToUse > 0 ? 'text-sm text-gray-500' : 'text-xl font-bold text-blue-600'}>
                    {formattedTotal}
                  </span>
                </div>
                {pointsToUse > 0 && (
                  <>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-gray-600">{t('checkout.rewardPoints.discount')}</span>
                      <span className="text-sm font-semibold text-emerald-600">
                        -{formatRewardPoints(pointsToUse, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm font-semibold text-gray-800">{t('checkout.rewardPoints.payable')}</span>
                      <span className="text-xl font-bold text-blue-600">{formattedPayable}</span>
                    </div>
                  </>
                )}
                {earnPreview > 0 && (
                  <p className="mt-2 text-xs text-emerald-700">
                    {t('checkout.rewardPoints.earnPreview', {
                      points: isKoreanCheckout ? earnPreview.toLocaleString('ko-KR') : formatRewardPoints(earnPreview, locale),
                    })}
                  </p>
                )}
                {membership?.next_tier && remainingToNextTier !== null && (
                  <p className="mt-1 text-xs text-violet-700">
                    {upgradesWithThisOrder
                      ? t('checkout.membership.upgradeNow', {
                          tier: t(`mypage.membership.tier.${membership.next_tier}`),
                          rate: ratePercent(membership.next_earn_rate),
                        })
                      : t('checkout.membership.toNext', {
                          tier: t(`mypage.membership.tier.${membership.next_tier}`),
                          amount: isKoreanCheckout
                            ? remainingToNextTier.toLocaleString('ko-KR')
                            : formatWalletAmount(remainingToNextTier, locale),
                          rate: ratePercent(membership.next_earn_rate),
                        })}
                  </p>
                )}
              </div>

              <div className="p-6 space-y-5">

                {/* ━━━ 적립 포인트 사용 (해외: Rewards 를 한 번에 적용) ━━━ */}
                {!isKoreanCheckout && pointBalance > 0 && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/60 p-4">
                    <input
                      type="checkbox"
                      checked={pointsToUse > 0}
                      onChange={(e) => setPointsInput(e.target.checked ? maxUsablePoints : 0)}
                      disabled={processing}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-emerald-600"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-gray-800">
                        {t('checkout.rewardPoints.apply', { amount: formatRewardPoints(maxUsablePoints, locale) })}
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-600">
                        {t('checkout.rewardPoints.balance', { points: formatRewardPoints(pointBalance, locale) })}
                      </span>
                    </span>
                  </label>
                )}

                {/* ━━━ 적립 포인트 사용 (한국어 결제, 보유 포인트가 있을 때) ━━━ */}
                {isKoreanCheckout && pointBalance > 0 && (
                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-800">{t('checkout.rewardPoints.title')}</span>
                      <span className="text-xs text-gray-600">
                        {t('checkout.rewardPoints.balance', { points: pointBalance.toLocaleString('ko-KR') })}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={maxUsablePoints}
                        value={pointsInput === 0 ? '' : pointsInput}
                        placeholder={t('checkout.rewardPoints.placeholder')}
                        onChange={(e) => {
                          const next = Math.floor(Number(e.target.value) || 0);
                          setPointsInput(Math.min(Math.max(0, next), maxUsablePoints));
                        }}
                        disabled={processing}
                        className="flex-1 min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-right font-semibold focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setPointsInput(pointsToUse === maxUsablePoints ? 0 : maxUsablePoints)}
                        disabled={processing}
                        className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {t('checkout.rewardPoints.useAll')}
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-gray-500">{t('checkout.rewardPoints.notice')}</p>
                  </div>
                )}

                {/* ━━━ 포인트로 전액 결제 ━━━ */}
                {coveredByPoints && (
                  <button
                    onClickCapture={askPreorderConsent}
                    onClick={handlePayWithPoints}
                    disabled={payingWithPoints}
                    className="w-full py-4 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-lg hover:shadow-xl"
                  >
                    {payingWithPoints ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        <span>{t('checkout.processing')}</span>
                      </>
                    ) : (
                      <>
                        <i className="ri-coins-line text-xl"></i>
                        <span>{t('checkout.rewardPoints.payWithPoints')}</span>
                      </>
                    )}
                  </button>
                )}

                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {/* 🔵 섹션 1: 카드 결제 (한국어: KG이니시스) */}
                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {isKoreanCheckout && !coveredByPoints && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <i className="ri-bank-card-line text-lg text-gray-700"></i>
                    <span className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                      {t('checkout.creditDebitWallets', 'Credit/Debit Card & Wallets')}
                    </span>
                  </div>

                  <div onClickCapture={askPreorderConsent}>
                    <CardPaymentButton
                      orderId={orderId}
                      amount={totalAmount}
                      orderName={items.length === 1 ? items[0].title : `${items.length} items`}
                      items={items}
                      userId={userId}
                      customerEmail={userEmail}
                      customerName={userName}
                      prepareOrder={prepareOrder}
                      onSuccess={(paymentId, dbOrderId) => handlePaymentComplete('card', paymentId, dbOrderId)}
                      onError={handlePaymentFailed}
                      onProcessing={handlePaymentStart}
                      compact
                    />
                  </div>
                </div>
                )}

                {/* OR 구분선 (한국어: KG이니시스↔카카오페이 사이) */}
                {isKoreanCheckout && !coveredByPoints && (
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px bg-gray-300"></div>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest select-none">OR</span>
                  <div className="flex-1 h-px bg-gray-300"></div>
                </div>
                )}

                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {/* 💳 섹션 2: 카드/기타 결제 (해외 전용, Lemon Squeezy 오버레이) */}
                {/* - 사이트 위 오버레이로 결제 (사이트 이탈 없음)             */}
                {/* - 앨범 자켓/이미지/실제 PDF는 LS에 전달하지 않음           */}
                {/* - PayPal 위에 노출되는 메인 결제 수단                      */}
                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {!isKoreanCheckout && !coveredByPoints && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <i className="ri-bank-card-line text-lg text-gray-700"></i>
                    <span className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                      {t('checkout.payWithCardTitle', 'Credit / Debit Card')}
                    </span>
                  </div>
                  <div onClickCapture={askPreorderConsent}>
                  <LemonSqueezyButton
                    orderId={orderId}
                    amount={totalAmount}
                    items={items}
                    prepareOrder={prepareOrder}
                    onSuccess={(paymentId, dbOrderId) => handlePaymentComplete('lemonsqueezy', paymentId, dbOrderId)}
                    onError={handlePaymentFailed}
                    onProcessing={handlePaymentStart}
                    compact
                  />
                  </div>
                </div>
                )}

                {/* OR 구분선 (해외: 카드 ↔ PayPal 사이) */}
                {!isKoreanCheckout && !coveredByPoints && (
                <div className="flex items-center gap-3 my-1">
                  <div className="flex-1 h-px bg-gray-300"></div>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest select-none">OR</span>
                  <div className="flex-1 h-px bg-gray-300"></div>
                </div>
                )}

                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {/* 🟡 섹션 3: PayPal 결제 (한국어 페이지에서는 숨김) */}
                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {!isKoreanCheckout && !coveredByPoints && (
                <div className="border-2 border-gray-200 rounded-xl p-4 bg-gray-50/50 hover:border-[#0070ba]/30 transition-colors space-y-3">
                  {/* 섹션 라벨 */}
                  <div className="flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-label="PayPal">
                      <path fill="#003087" d="M20.1 7.7c.1-.6.1-1.2 0-1.7C19.5 3.8 17.3 3 14.6 3H7.4c-.5 0-.9.3-1 .8L4 18.7c0 .4.2.7.6.7h3.7l.9-5.8v.2c.1-.5.5-.8 1-.8h2c3.9 0 6.9-1.6 7.8-6.2 0-.1 0-.2.1-.3v.2z"/>
                      <path fill="#0070E0" d="M9.7 7.8c.1-.3.2-.5.5-.7.1-.1.3-.1.4-.1h6.1c.7 0 1.4.1 2 .2.2 0 .3.1.5.1.2.1.3.1.5.2.1 0 .1 0 .2.1.2.1.3.2.5.3-.3-1.8-2-3.5-5-3.5h-6c-.5 0-1 .4-1.1.9L6 18.8c0 .3.2.6.5.6h3.7l1-5.8.5-5.8z"/>
                    </svg>
                    <span className="text-sm font-semibold text-gray-700">
                      Pay with PayPal
                    </span>
                  </div>

                  {/* PayPal SPB 버튼 */}
                  <div className="relative">
                    {/* PayPal 버튼은 결제사 화면(iframe)이라 클릭을 가로챌 수 없어 동의 전까지 투명 버튼으로 덮는다 */}
                    {needsPreorderConsent && (
                      <button
                        type="button"
                        aria-label="PayPal"
                        onClick={() => setConsentOpen(true)}
                        className="absolute inset-0 z-[200] cursor-pointer"
                      />
                    )}
                    <PayPalPaymentButton
                      key={`paypal-${pointsToUse}`}
                      orderId={orderId}
                      amount={totalAmount}
                      items={items}
                      prepareOrder={prepareOrder}
                      onSuccess={(paymentId, dbOrderId) => handlePaymentComplete('paypal', paymentId, dbOrderId)}
                      onError={handlePaymentFailed}
                      onProcessing={handlePaymentStart}
                      compact
                    />
                  </div>
                </div>
                )}

                {/* ━━━ 카카오페이 버튼 (한국어 페이지에서만 표시) ━━━ */}
                {isKoreanCheckout && !coveredByPoints && (
                <div onClickCapture={askPreorderConsent}>
                  <KakaoPayButton
                    orderId={orderId}
                    amount={totalAmount}
                    orderName={items.length === 1 ? items[0].title : `${items.length} items`}
                    items={items.map((item) => ({
                      sheet_id: item.sheet_id,
                      title: item.title,
                      price: item.price,
                    }))}
                    userEmail={userEmail}
                    prepareOrder={prepareOrder}
                    onSuccess={(paymentId, dbOrderId) => handlePaymentComplete('kakaopay', paymentId, dbOrderId)}
                    onError={handlePaymentFailed}
                    onProcessing={handlePaymentStart}
                    compact
                  />
                </div>
                )}

                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {/* 🟠 캐쉬 결제 (아코디언) - 해외는 Credits 로 표시 */}
                {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
                {!coveredByPoints && (
                  <div className="border-t border-gray-200 pt-3 mt-1">
                    <button
                      onClick={() => setShowCashForm(!showCashForm)}
                      disabled={processing}
                      className="w-full py-3 px-4 border-2 border-gray-200 rounded-xl hover:border-yellow-400 hover:bg-yellow-50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center group-hover:bg-yellow-200 transition-colors">
                          <i className="ri-coins-line text-xl text-yellow-600"></i>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 text-sm">{t('checkout.usePoints')}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {cashBalance > 0
                              ? t('checkout.usePointsDesc', { balance: formatWalletAmount(cashBalance, locale) })
                              : t('checkout.cashPay.bonusHint')}
                          </p>
                        </div>
                        <i className={`ri-arrow-${showCashForm ? 'up' : 'down'}-s-line text-xl text-gray-400 group-hover:text-yellow-600 transition-colors`}></i>
                      </div>
                    </button>

                    {showCashForm && (
                      <div className="mt-3" onClickCapture={askPreorderConsent}>
                        <CashPaymentForm
                          orderId={orderId}
                          orderTotal={totalAmount}
                          amount={payableAmount}
                          availableCash={cashBalance}
                          userId={userId}
                          prepareOrder={prepareOrder}
                          onChargeShortfall={handleChargeShortfall}
                          charging={chargingShortfall}
                          autoPay={autoPayCash}
                          notice={cashNotice}
                          items={items.map((item) => ({
                            id: item.id,
                            sheet_id: item.sheet_id,
                            title: item.title,
                            price: item.price,
                          }))}
                          onSuccess={(dbOrderId) => handlePaymentComplete('points', undefined, dbOrderId)}
                          onError={handlePaymentFailed}
                          onProcessing={handlePaymentStart}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* 보안 표시 */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                    <i className="ri-shield-check-line text-green-600"></i>
                    <span>{t('checkout.securePayment')}</span>
                  </div>

                  {/* 결제 가능한 카드/수단 브랜드 (해외 결제 화면에서만 표시) */}
                  {!isKoreanCheckout && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      {[
                        { icon: 'ri-visa-fill', label: 'Visa', color: '#1434CB' },
                        { icon: 'ri-mastercard-fill', label: 'Mastercard', color: '#EB001B' },
                        { icon: 'ri-paypal-fill', label: 'PayPal', color: '#003087' },
                        { icon: 'ri-apple-fill', label: 'Apple Pay', color: '#111827' },
                        { icon: 'ri-google-fill', label: 'Google Pay', color: '#4285F4' },
                      ].map((brand) => (
                        <span
                          key={brand.label}
                          title={brand.label}
                          aria-label={brand.label}
                          className="inline-flex items-center justify-center h-7 w-11 rounded-md border border-gray-200 bg-white"
                        >
                          <i className={`${brand.icon} text-xl`} style={{ color: brand.color }}></i>
                        </span>
                      ))}
                      {/* American Express는 아이콘이 없어 텍스트 배지로 표기 */}
                      <span
                        title="American Express"
                        aria-label="American Express"
                        className="inline-flex items-center justify-center h-7 px-2 rounded-md border border-gray-200 bg-white text-[10px] font-bold tracking-tight text-[#1F72CD]"
                      >
                        AMEX
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {consentOpen && (
        <PreorderConsentDialog items={preorderItems} onAgree={agreePreorder} onCancel={closePreorderConsent} />
      )}
    </div>
  );
}
