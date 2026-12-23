/**
 * 드럼커버는 제목이 "Golden (Drum Cover by Cobus)"처럼 등록돼 있어, 카드에서는 곡 제목과 드러머를 나눠 보여 준다.
 * 이름이 분명히 적힌 경우만 나누고, "(Drum Cover)"·"(Full Band Cover)"처럼 이름이 없으면 원래 글자를 그대로 둔다.
 */
const DRUMMER_PATTERNS = [
  /\s*\(\s*(?:drum\s*cover|cover\s+drums?|drums?)\s+by\s+([^()]+?)\s*\)\s*(?:\.pdf)?\s*$/i,
  /\s*\(\s*(?:드러머|드럼커버|드럼)\s+([^()]+?)\s*\)\s*$/,
  // "(Matt McGuire Drum Cover)": 이름 두세 단어일 때만
  /\s*\(\s*([A-Z][\w'’-]*(?:\s+[A-Z][\w'’-]*){1,2})\s+drum\s+cover\s*\)\s*$/i,
];
const NOT_A_NAME = /\b(band|full|live|season|op|ed|ver|version)\b|\d{2,}/i;

// 등록할 때 붙여 쓰거나 모두 대문자로 적힌 이름
const NAME_FIXES: Record<string, string> = {
  'j-rodsullivan': 'J-rod Sullivan',
  danielbernard: 'Daniel Bernard',
  cobus: 'Cobus',
};

function splitText(text: string): { text: string; drummer: string } | null {
  for (const pattern of DRUMMER_PATTERNS) {
    const match = text.match(pattern);
    if (!match || !match.index) continue;
    const name = match[1].trim();
    if (NOT_A_NAME.test(name)) continue;
    return { text: text.slice(0, match.index).trim(), drummer: NAME_FIXES[name.toLowerCase()] ?? name };
  }
  return null;
}

export function splitCoverDrummer(title: string, artist: string): { title: string; artist: string; drummer: string } {
  const fromTitle = splitText(title || '');
  if (fromTitle) return { title: fromTitle.text, artist, drummer: fromTitle.drummer };
  const fromArtist = splitText(artist || '');
  if (fromArtist) return { title, artist: fromArtist.text, drummer: fromArtist.drummer };
  return { title, artist, drummer: '' };
}
