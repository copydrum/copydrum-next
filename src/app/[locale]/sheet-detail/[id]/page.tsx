import { notFound, permanentRedirect } from 'next/navigation';
import { localeFromPathSegment, localeToPath } from '@/lib/seo/hreflang';
import { createPublicServerClient } from '@/lib/supabase/publicServer';

// 옛 주소 /{언어}/sheet-detail/{id} → /{언어}/drum-sheet/{slug} 로 영구 이동(308).
// 없는 id 는 404 상태 코드. (예전엔 200 으로 열리고 canonical 이 홈이라 중복·Soft 404 가 생겼다)

function isUUID(str: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

export default async function SheetDetailRedirect({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: localePath, id: rawId } = await params;
  const id = decodeURIComponent(rawId);
  const localeSegment = localeToPath[localeFromPathSegment(localePath)] || 'en';

  if (!isUUID(id)) notFound();

  const supabase = createPublicServerClient();
  const { data: sheet } = await supabase.from('drum_sheets').select('slug').eq('id', id).maybeSingle();

  if (!sheet) notFound();

  permanentRedirect(`/${localeSegment}/drum-sheet/${encodeURIComponent(sheet.slug || id)}`);
}
