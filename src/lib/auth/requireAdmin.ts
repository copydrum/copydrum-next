import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/requireUser';
import { createServiceRoleClient } from '@/lib/supabase/admin';

/**
 * 관리자 전용 API 의 첫 줄에서 부른다.
 * 관리자이면 null, 아니면 그대로 돌려줄 401/403 응답을 반환한다.
 * (미들웨어는 /api 를 지나치므로 service role 을 쓰는 API 는 스스로 확인해야 한다)
 */
export async function denyUnlessAdmin(): Promise<NextResponse | null> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ success: false, error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { data: profile } = await createServiceRoleClient()
    .from('profiles')
    .select('role, is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || !(profile.is_admin === true || profile.role === 'admin')) {
    return NextResponse.json({ success: false, error: '관리자만 사용할 수 있습니다.' }, { status: 403 });
  }
  return null;
}
