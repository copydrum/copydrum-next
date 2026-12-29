/**
 * 구매 후 제작(PREORDER) 악보 사이트맵 나누기.
 * 사이트맵 파일 하나에는 주소를 50,000개까지만 담을 수 있어, 곡이 많은 PREORDER 는
 * /sitemap/{lang}-preorder-{번호}.xml 로 따로 뺀다. (한국어·영어만 제공)
 */
export const PREORDER_SITEMAP_LANGS = ['ko', 'en'];
export const PREORDER_SITEMAP_SIZE = 20000;
