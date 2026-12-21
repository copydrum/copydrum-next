import { NextResponse } from 'next/server';

/**
 * 검색창에 유튜브 주소를 붙여 넣었을 때 영상 제목·채널 이름을 알려 준다 (유튜브 공개 oEmbed).
 * 사이트 검색이 그 제목으로 곡을 찾는 데만 쓴다.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
    return NextResponse.json({ error: 'invalid id' }, { status: 400 });
  }
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
      { next: { revalidate: 86400 } },
    );
    if (!res.ok) return NextResponse.json({ error: 'not found' }, { status: 404 });
    const data = (await res.json()) as { title?: string; author_name?: string };
    return NextResponse.json(
      { title: data.title || '', author: data.author_name || '' },
      { headers: { 'Cache-Control': 'public, s-maxage=86400' } },
    );
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 502 });
  }
}
