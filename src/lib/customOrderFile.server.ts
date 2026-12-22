import { createServiceRoleClient } from '@/lib/supabase/admin';
import { CUSTOM_ORDER_BUCKET } from '@/lib/customOrderDownload';

/** 주문제작 파일의 서명 주소를 만든다. 서버 전용이며 볼 권한은 부르는 쪽에서 확인해야 한다. */
export async function signCustomOrderFile(
  path: string,
  options: { expiresIn: number; download?: string },
): Promise<string | null> {
  const { data, error } = await createServiceRoleClient()
    .storage.from(CUSTOM_ORDER_BUCKET)
    .createSignedUrl(path, options.expiresIn);
  if (!data?.signedUrl) {
    console.error('[customOrderFile] 서명 주소 발급 실패:', path, error);
    return null;
  }
  if (!options.download) return data.signedUrl;

  // 라이브러리의 download 옵션은 파일 이름의 & 와 # 을 바꿔 주지 않아 직접 붙인다
  const url = new URL(data.signedUrl);
  url.searchParams.set('download', options.download.replace(/[\\/:*?"<>|\r\n]+/g, '_'));
  return url.toString();
}
