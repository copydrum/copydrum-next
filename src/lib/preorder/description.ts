/**
 * 선주문 대량 등록 때 자동으로 넣는 설명인지 확인한다 ("아직 PDF로 제작되지 않았으나…").
 * 완성된 뒤에도 남으면 바로 살 수 있는 악보가 아직 없는 것처럼 보이므로 완성할 때 지운다.
 * 직접 쓴 설명은 해당하지 않는다. 문구는 bulk-preorder/route.ts 의 generateSeoDescriptions 와 같아야 한다.
 */
export function isAutoPreorderDescription(description: unknown): boolean {
  const text = typeof description === 'string' ? description : JSON.stringify(description ?? '');
  return text.includes('본 악보는 아직 PDF로 제작되지 않았으나, 결제해 주시면');
}

/** 선주문 곡의 검색 결과용 설명. 선주문 페이지는 한국어·영어만 검색에 올린다. */
export function preorderSeoDescription(locale: string, title: string, artist: string, drumSolo = false): string {
  if (drumSolo) {
    return locale === 'ko'
      ? `"${title}" (${artist}) 드럼 악보. 구매 후 제작하는 악보로 영업일 기준 7~10일 안에 완성됩니다. 완성되면 이메일로 알려드리고 PDF로 다운로드할 수 있습니다.`
      : `Drum sheet music for "${title}" by ${artist}, made after purchase and ready within 7–10 business days (Korea time). We email you when the PDF is ready to download.`;
  }
  return locale === 'ko'
    ? `"${title}" (${artist}) 드럼 악보. 구매 후 제작하는 악보로 90% 이상 24시간 안에 완성됩니다. 완성되면 이메일로 알려드리고 PDF로 다운로드할 수 있습니다.`
    : `Drum sheet music for "${title}" by ${artist}, made after purchase. Over 90% is ready within 24 hours (excluding weekends and holidays). We email you when the PDF is ready to download.`;
}
