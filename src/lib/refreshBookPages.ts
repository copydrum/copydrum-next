/** 교재·악보집을 저장한 뒤 첫 화면과 상품 페이지를 바로 새로 만든다. 실패해도 저장은 끝난 상태라 알리지 않는다 */
export async function refreshBookPages(slug?: string | null) {
  try {
    await fetch('/api/admin/revalidate-book', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug || null }),
    });
  } catch (error) {
    console.warn('[refresh-book-pages] 화면 갱신 요청 실패:', error);
  }
}
