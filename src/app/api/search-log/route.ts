import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/search-log
//   사이트 검색어와 결과 수를 남긴다 (곡 선정 자료).
//   이메일·IP·회원 ID는 저장하지 않는다. 기록 실패는 검색에 영향을 주지 않도록 항상 200.
// ─────────────────────────────────────────────────────────────────────────────

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 200) : '';
    if (!query) return NextResponse.json({ ok: true });

    const resultCount =
      typeof body.resultCount === 'number' && Number.isFinite(body.resultCount)
        ? Math.max(0, Math.min(100000, Math.round(body.resultCount)))
        : 0;
    const isFuzzy = body.isFuzzy === true;
    const exactCount =
      typeof body.exactCount === 'number' && Number.isFinite(body.exactCount)
        ? Math.max(0, Math.min(100000, Math.round(body.exactCount)))
        : isFuzzy
          ? 0
          : resultCount;
    const locale = typeof body.locale === 'string' ? body.locale.slice(0, 10) : null;
    const device = body.device === 'mobile' ? 'mobile' : 'desktop';
    const isMember = body.isMember === true;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceRoleKey) return NextResponse.json({ ok: true });

    const supabase = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await supabase.from('search_logs').insert({
      query,
      query_normalized: normalize(query),
      result_count: resultCount,
      exact_count: exactCount,
      is_fuzzy: isFuzzy,
      locale,
      device,
      is_member: isMember,
    });
    if (error) console.warn('[search-log] insert 실패(무시):', error.message);
  } catch (e) {
    console.warn('[search-log] 처리 예외(무시):', e instanceof Error ? e.message : String(e));
  }
  return NextResponse.json({ ok: true });
}
