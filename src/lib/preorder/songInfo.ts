const DIFFICULTIES: Record<string, string> = {
  초급: '초급', 초보: '초급', 입문: '초급', beginner: '초급', easy: '초급', 하: '초급',
  중급: '중급', 중: '중급', intermediate: '중급', medium: '중급',
  고급: '고급', 상: '고급', advanced: '고급', hard: '고급',
};

/**
 * 선주문 엑셀의 난이도·BPM 칸을 사이트에 저장하는 값으로 바꾼다.
 * 비어 있으면 null, 알아볼 수 없으면 null 과 함께 관리자에게 보여 줄 문구를 돌려준다.
 */
export function parsePreorderSongInfo(rawDifficulty: unknown, rawTempo: unknown) {
  const problems: string[] = [];

  const difficultyText = String(rawDifficulty ?? '').trim();
  const difficulty = DIFFICULTIES[difficultyText.toLowerCase()] ?? null;
  if (difficultyText && !difficulty) {
    problems.push(`난이도 "${difficultyText}"를 알 수 없어 비워 둠 (초급·중급·고급 중 하나로 적어 주세요)`);
  }

  // "120", "120 BPM", "BPM 120", 119.98 모두 받는다. "120~140" 처럼 숫자가 여럿이면 정할 수 없다.
  const tempoText = String(rawTempo ?? '').trim();
  const numbers = tempoText.match(/\d+(?:\.\d+)?/g) ?? [];
  const value = numbers.length === 1 ? Math.round(Number(numbers[0])) : 0;
  const tempo = value >= 20 && value <= 400 ? value : null;
  if (tempoText && tempoText !== '0' && tempo === null) {
    problems.push(`BPM "${tempoText}"를 알 수 없어 비워 둠 (숫자 하나로 적어 주세요)`);
  }

  return { difficulty, tempo, problems };
}
