/**
 * 사이트 검색 보조 (2026-12-21)
 * - 한글로 쓴 해외 가수·곡 이름을 영문으로 바꿔 다시 찾기 (와이프아웃 → wipe out)
 * - 뒤에 붙여 쓴 '드럼·악보' 같은 말 떼기 (체념드럼 → 체념)
 * - 유튜브 주소에서 영상 번호 꺼내기
 * 검색 기록(search_logs 12/15~20)에서 곡은 있는데 0건이 나온 경우를 고치려는 것.
 */
import KOREAN_ALIASES from './koreanAliases.json';

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

/** 한글 음절을 자모로 푼다 ("티나" → "ㅌㅣㄴㅏ"). 한 글자 오타를 비슷하게 보려는 것 */
export function hangulJamo(input: string): string {
  let out = '';
  for (const ch of input) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code <= 11171) {
      out += CHO[Math.floor(code / 588)] + JUNG[Math.floor((code % 588) / 28)];
      const t = code % 28;
      if (t > 0) out += JONG[t];
    } else {
      out += ch;
    }
  }
  return out;
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

const HAS_HANGUL = /[가-힣]/;
/** 영문 이름을 검색 낱말로. 쉼표·슬래시 같은 기호는 검색 조건을 깨뜨리니 빈칸으로 (AC/DC → AC DC, Earth, Wind & Fire → Earth Wind Fire) */
const toWords = (value: string) =>
  value
    .replace(/[()[\]{},.!?;:'"\-_~`@#$^&*+=|<>/\\·•’]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
const squash = (s: string) => s.toLowerCase().replace(/[\s\-·.,'’&()]+/g, '');

type AliasEntry = { key: string; jamo: string; value: string };
const ALIAS_ENTRIES: AliasEntry[] = Object.entries(KOREAN_ALIASES as Record<string, string>).map(([k, v]) => ({
  key: squash(k),
  jamo: hangulJamo(squash(k)),
  value: v,
}));
const ALIAS_BY_KEY = new Map(ALIAS_ENTRIES.map((e) => [e.key, e.value]));

/** 한글 낱말 하나를 영문 이름으로. 정확히 맞으면 그대로, 3음절 이상이면 자모 1글자 차이까지 봐준다 (티타터너 → tina turner) */
function lookupAlias(token: string): string | null {
  const key = squash(token);
  if (!key || !HAS_HANGUL.test(key)) return null;
  const exact = ALIAS_BY_KEY.get(key);
  if (exact) return exact;
  if (key.length < 3) return null;
  const jamo = hangulJamo(key);
  let best: AliasEntry | null = null;
  for (const entry of ALIAS_ENTRIES) {
    if (entry.key.length < 3) continue;
    if (editDistance(jamo, entry.jamo, 1) <= 1) {
      if (best) return null; // 두 개 이상이면 헷갈리니 쓰지 않는다
      best = entry;
    }
  }
  return best ? best.value : null;
}

/**
 * 한글 별칭을 영문으로 바꾼 검색 낱말들. 바꿀 것이 없으면 null.
 * 1) 검색어 전체를 붙여서 한 번 (티나 터너 → tina turner)
 * 2) 낱말마다 (toto 로잔나 → toto rosanna, 벤처스 와이프아웃 → the ventures wipe out)
 * 3) 붙여 쓴 '가수+곡'을 앞뒤로 나눠서 (티나터너프라우드메리 같은 경우)
 */
export function expandKoreanAliases(words: string[]): string[] | null {
  if (!words.some((w) => HAS_HANGUL.test(w))) return null;
  const whole = lookupAlias(words.join(''));
  if (whole) return toWords(whole);

  let changed = false;
  const out: string[] = [];
  for (const word of words) {
    const direct = lookupAlias(word);
    if (direct) {
      out.push(...toWords(direct));
      changed = true;
      continue;
    }
    // 붙여 쓴 두 별칭: 앞부분과 뒷부분이 모두 별칭이면 나눈다
    const key = squash(word);
    let split: string[] | null = null;
    if (HAS_HANGUL.test(key) && key.length >= 4) {
      for (let i = 2; i <= key.length - 2 && !split; i += 1) {
        const a = ALIAS_BY_KEY.get(key.slice(0, i));
        const b = ALIAS_BY_KEY.get(key.slice(i));
        if (a && b) split = [...toWords(a), ...toWords(b)];
      }
    }
    if (split) {
      out.push(...split);
      changed = true;
    } else {
      out.push(word);
    }
  }
  return changed ? out : null;
}

// 뒤에 붙여 쓰는 말. 긴 것부터 뗀다
const GLUED_SUFFIXES = ['드럼악보', '드럼커버', '드럼보', '드럼', '악보', '커버', 'ドラム譜', 'ドラム', '楽譜', '鼓谱', '乐谱'];

/** "체념드럼" → "체념". 뗄 말이 없거나 떼고 남는 것이 1글자 미만이면 null */
export function stripGluedFillers(words: string[]): string[] | null {
  let changed = false;
  const out = words.map((word) => {
    for (const suffix of GLUED_SUFFIXES) {
      if (word.length > suffix.length && word.endsWith(suffix)) {
        changed = true;
        return word.slice(0, -suffix.length);
      }
    }
    return word;
  });
  return changed ? out.filter(Boolean) : null;
}

/** 유튜브 주소면 영상 번호(11자), 아니면 null */
export function parseYouTubeVideoId(query: string): string | null {
  const q = query.trim();
  if (!/youtu\.?be/i.test(q)) return null;
  const m =
    q.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) ||
    q.match(/[?&]v=([A-Za-z0-9_-]{11})/) ||
    q.match(/youtube\.com\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** 유튜브 영상 제목에서 검색에 쓸 말만 남긴다 ("Superstition (Official Audio)" → "Superstition") */
export function cleanYouTubeTitle(title: string): string {
  return title
    .replace(/[\[(【][^\])】]*(official|audio|video|lyrics?|mv|m\/v|live|remaster(ed)?|hd|4k|가사|공식)[^\])】]*[\])】]/gi, ' ')
    .replace(/\b(official\s+(music\s+)?video|official\s+audio|lyrics?\s+video|music\s+video)\b/gi, ' ')
    .replace(/drum\s*cover|드럼\s*커버|drum\s*sheet|드럼\s*악보/gi, ' ')
    .replace(/[|｜]+.*$/, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
