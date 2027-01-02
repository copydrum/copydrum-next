/**
 * 드럼레슨 교재의 한 줄 설명과 핵심 내용 3줄.
 * 상품 소개 글(table_of_contents)에서 뽑은 내용이라, 소개 글을 바꾸면 여기도 함께 고친다.
 * 다른 언어는 lessonBookHighlights.i18n.json 에 있고, 없으면 영어를 보여 준다.
 */
import translatedHighlights from './lessonBookHighlights.i18n.json';

interface HighlightText {
  tagline: string;
  points: string[];
}

const TRANSLATED_HIGHLIGHTS: Record<string, Record<string, HighlightText>> = translatedHighlights;

const LESSON_BOOK_HIGHLIGHTS: Record<string, { ko: HighlightText; en: HighlightText }> = {
  // 바로 써먹는 필수 컴비네이션 50 VOL.1
  '4a402c5a-c029-4db9-a549-5148c8a3a01c': {
    ko: {
      tagline: '실전 필인 50개를 기초부터 차근차근',
      points: [
        '실제 연주에 쓰는 손발 컴비네이션 50개',
        '헷갈리기 쉬운 스티킹(R·L·K)을 명확하게 표기',
        '8비트는 되는데 필인에서 흔들리는 분께 추천',
      ],
    },
    en: {
      tagline: '50 practical fills, step by step',
      points: [
        '50 hand-and-foot combinations for real playing',
        'Clear sticking (R, L, K) in the notation',
        'For drummers whose timing slips when a fill comes in',
      ],
    },
  },
  // 바로 써먹는 필수 컴비네이션 50 VOL.2
  'fd19593c-5811-4e23-bb6d-4d4a40e8c5f2': {
    ko: {
      tagline: 'VOL.1 다음 단계, 새로운 필인 50개',
      points: [
        '한 단계 높은 새 컴비네이션 패턴 50개',
        '헷갈리기 쉬운 스티킹(R·L·K)을 명확하게 표기',
        '탐 이동과 킥 연결을 매끄럽게 만들고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: 'The next step after VOL.1: 50 new fills',
      points: [
        '50 new, more advanced combination patterns',
        'Clear sticking (R, L, K) in the notation',
        'For drummers who want smoother tom moves and kick links',
      ],
    },
  },
  // 40 필수 루디먼트 : 실전 응용 연습 포함
  '14bb7715-270f-4a7b-a762-94ca146c8f57': {
    ko: {
      tagline: '국제 표준 루디먼트 40개와 응용 연습',
      points: [
        '싱글 스트로크 롤부터 트리플 라타마큐까지 40개 수록',
        '루디먼트마다 실전 응용 예제 악보 포함',
        '기초를 다지는 입문자부터 고급 연주자까지 추천',
      ],
    },
    en: {
      tagline: 'All 40 standard rudiments with exercises',
      points: [
        'All 40, from Single Stroke Roll to Triple Ratamacue',
        'Application exercises for every rudiment',
        'For beginners building a foundation and advanced players alike',
      ],
    },
  },
  // 바로 써먹는 실용음악과 합격 드럼 솔로 VOL.1
  'df2049a3-ae20-4e9e-844b-7daebf270541': {
    ko: {
      tagline: '입시 무대용 드럼 솔로 15곡',
      points: [
        '처음부터 끝까지 완성된 솔로 15곡',
        '리니어 패턴과 6연음 컴비네이션 수록',
        '실용음악과 입시를 준비하는 분께 추천',
      ],
    },
    en: {
      tagline: '15 complete drum solos for auditions',
      points: [
        '15 full solos, arranged from start to finish',
        'Linear patterns and sextuplet combinations',
        'For drummers preparing a college audition',
      ],
    },
  },
  // 바로 써먹는 실용음악과 합격 드럼 솔로 VOL.2
  'b823d746-ff22-49c4-a9ff-a5d56841d714': {
    ko: {
      tagline: '입시 무대용 새로운 드럼 솔로 15곡',
      points: [
        '처음부터 끝까지 완성된 새 솔로 15곡',
        'VOL.1보다 다채로운 리니어 패턴과 컴비네이션',
        '실용음악과 입시와 오디션을 준비하는 분께 추천',
      ],
    },
    en: {
      tagline: '15 new drum solos for auditions',
      points: [
        '15 brand-new solos, complete from start to finish',
        'More varied linear patterns and combinations than VOL.1',
        'For drummers preparing a college audition or showcase',
      ],
    },
  },
  // 입시 전공생을 위한 드럼명곡집 VOL.1
  'cec1735b-cbfd-496d-aae7-b192a76ebe41': {
    ko: {
      tagline: '퓨전 재즈와 펑크 입시 명곡 21곡',
      points: [
        '데이브 웨클, 데니스 체임버스, 히로미 등 21곡',
        '곡마다 원곡 QR과 연습할 곳 3군데 정리',
        '실용음악과 입시와 오디션을 준비하는 분께 추천',
      ],
    },
    en: {
      tagline: '21 fusion and funk audition classics',
      points: [
        '21 tracks: Dave Weckl, Dennis Chambers, Hiromi and more',
        'A QR code for the recording and 3 practice spots for each piece',
        'For drum majors preparing auditions',
      ],
    },
  },
  // 입시 전공생을 위한 드럼명곡집 vol.2
  'aef0cd8c-dfac-4305-869f-5a8d5ce25ed0': {
    ko: {
      tagline: '가스펠 촙과 드럼 솔로 등 입시곡 31곡',
      points: [
        '아론 스피어스, 에릭 무어, 토니 로이스터 주니어 등 31곡',
        '29곡에 영상·음원 QR, 곡마다 연습할 곳 3군데 정리',
        '난도 높은 입시곡을 준비하는 분께 추천',
      ],
    },
    en: {
      tagline: '31 audition pieces: gospel chops and solos',
      points: [
        '31 tracks: Aaron Spears, Eric Moore, Tony Royster Jr. and more',
        'Video or audio QR codes for 29 pieces, and 3 practice spots for every piece',
        'For drum majors preparing high-level auditions',
      ],
    },
  },
  // 입시 전공생을 위한 드럼명곡집 VOL.3
  'de7ee9f2-6105-4694-b675-862b4f0baa7f': {
    ko: {
      tagline: 'QR로 영상을 보며 연습하는 입시곡 29곡',
      points: [
        '크리스 콜먼, 아니카 닐스, 개빈 해리슨 등 29곡',
        '곡마다 영상·음원 QR과 연습할 곳 3군데 정리',
        '영상을 보고 입시곡을 고르고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '29 audition pieces with video QR codes',
      points: [
        '29 tracks: Chris Coleman, Anika Nilles, Gavin Harrison and more',
        'A video or audio QR code and 3 practice spots for each piece',
        'For drummers who want to watch before choosing an audition piece',
      ],
    },
  },
  // 바로 써먹는 예배 드럼 VOL.1
  'a892cc6f-60fd-49f9-a5e0-8002a0713e2b': {
    ko: {
      tagline: '찬양팀 드러머를 위한 리듬 50개와 필인',
      points: [
        '50레슨, 10주 구성: 레슨마다 리듬 하나, 필인 세 개, 8마디로 이어 치기를 한 쪽에',
        '헷갈리기 쉬운 오른손, 왼손, 킥 순서를 R, L, K로 표시',
        '찬양팀에서 드럼을 맡은 지 얼마 안 된 분께 추천',
      ],
    },
    en: {
      tagline: '50 grooves and fills for worship team drummers',
      points: [
        '50 lessons over 10 weeks: one groove, three fills and an 8-bar exercise on a single page',
        'Right hand, left hand and kick marked as R, L and K',
        'For drummers who are new to a worship team',
      ],
    },
  },
  // 바로 써먹는 예배 드럼 VOL.2
  'd8532d78-cc3a-4806-93e2-8abd11c5087a': {
    ko: {
      tagline: '절에서 후렴으로 넘어가는 리듬과 필인',
      points: [
        '50레슨, 10주 구성: 레슨마다 이어 칠 리듬, 넘어가는 필인과 돌아오는 필인, 8마디로 이어 치기를 한 쪽에',
        '헷갈리기 쉬운 오른손, 왼손, 킥 순서를 R, L, K로 표시',
        '리듬은 치는데 후렴으로 넘어갈 때 어색한 분께 추천',
      ],
    },
    en: {
      tagline: 'Grooves and fills that take you from verse to chorus',
      points: [
        '50 lessons over 10 weeks: grooves to connect, a fill to lead in, a fill to return and an 8-bar exercise on a single page',
        'Right hand, left hand and kick marked as R, L and K',
        'For drummers who can hold a groove but feel awkward going into the chorus',
      ],
    },
  },
  // 바로 써먹는 예배 드럼 VOL.3
  'b8e68438-6d8b-4b4a-829e-88386fecca12': {
    ko: {
      tagline: '빌드업부터 끝맺음까지, 한 곡을 이끄는 드럼',
      points: [
        '50레슨, 10주 구성: 레슨마다 중요한 마디를 따로 익힌 뒤 8마디로 이어 치기를 한 쪽에 (45번과 50번은 40마디)',
        '헷갈리기 쉬운 오른손, 왼손, 킥 순서를 R, L, K로 표시',
        '후렴 앞에서 소리를 어떻게 키울지 막막한 분께 추천',
      ],
    },
    en: {
      tagline: 'Drumming that leads a whole song, from build-up to ending',
      points: [
        '50 lessons over 10 weeks: learn the key bars on their own, then play them in an 8-bar exercise on the same page (Lessons 45 and 50 are 40 bars long)',
        'Right hand, left hand and kick marked as R, L and K',
        'For drummers who are not sure how to build into a chorus',
      ],
    },
  },
  // 예배 드럼 고급편 VOL.1
  '08ebdbaa-59e7-4634-9fa2-5ac1820e85f2': {
    ko: {
      tagline: '찬양에 바로 쓰는 고급 리듬과 필인 70레슨',
      points: [
        '70레슨, 7장 구성: 레슨마다 리듬 2개와 필인 2개, 8마디로 이어 치기를 한 쪽에',
        '필인마다 오른손, 왼손, 킥 순서를 R, L, K로 표시',
        '기본 리듬은 익숙하고, 이제 화려한 필인을 치고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '70 lessons of advanced grooves and fills for worship',
      points: [
        '70 lessons in 7 chapters: each page has two grooves, two fills and an 8-bar exercise that joins them',
        'Right hand, left hand and kick marked as R, L and K',
        'For drummers who know the basic grooves and want bigger fills',
      ],
    },
  },
  // 처음 배우는 드럼 리듬 50
  '0845c1d8-e064-4dcc-a33b-56087c7e2226': {
    ko: {
      tagline: '4분음표부터 셔플까지, 쉬운 것부터 차례로',
      points: [
        '50레슨: 레슨마다 리듬 하나를 네 가지로 나눠서 익힌 뒤 8마디로 이어 치기를 한 쪽에',
        '헷갈리기 쉬운 오른손, 왼손, 킥 순서를 R, L, K로 표시',
        '드럼을 이제 막 시작한 분께 추천',
      ],
    },
    en: {
      tagline: 'From quarter notes to a shuffle, easiest first',
      points: [
        '50 lessons: learn one groove in four small parts, then play it in an 8-bar exercise on the same page',
        'Right hand, left hand and kick marked as R, L and K',
        'For anyone just starting the drums',
      ],
    },
  },
  // 퀸 드럼 악보집
  '86949c5e-6e76-4833-a245-92fd3eef2681': {
    ko: {
      tagline: '퀸 대표곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        "Bohemian Rhapsody, Don't Stop Me Now, We Will Rock You 등 수록",
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        'Live Aid 공연 버전 4곡 포함',
      ],
    },
    en: {
      tagline: '26 Queen songs, arranged from easy to challenging',
      points: [
        "Includes Bohemian Rhapsody, Don't Stop Me Now, We Will Rock You and more",
        '3 practice spots with playing tips for every song',
        '4 songs in their Live Aid versions',
      ],
    },
  },
  // 토토 드럼 악보집
  '517338fe-60fb-485c-aebf-0138bbe81608': {
    ko: {
      tagline: '토토 대표곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Africa, Rosanna, Hold the Line 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '셔플과 그루브를 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 Toto songs, arranged from easy to challenging',
      points: [
        'Includes Africa, Rosanna, Hold the Line and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn shuffles and grooves through real songs',
      ],
    },
  },
  // 그린데이 드럼 악보집
  '4d9c795f-e41a-455a-9cec-4c1a77b537ce': {
    ko: {
      tagline: '그린데이 대표곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Basket Case, American Idiot, Boulevard of Broken Dreams 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '빠르고 힘 있는 펑크 록 드럼을 치고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 Green Day songs, arranged from easy to challenging',
      points: [
        'Includes Basket Case, American Idiot, Boulevard of Broken Dreams and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to play fast, powerful punk rock',
      ],
    },
  },
  // 장범준·버스커 버스커 드럼 악보집
  'c4e8d7d7-b641-4753-8264-6e7798ec4ed2': {
    ko: {
      tagline: '장범준·버스커 버스커 대표곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        '벚꽃 엔딩, 여수 밤바다, 흔들리는 꽃들 속에서 네 샴푸향이 느껴진거야 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 셔플, 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 Jang Beom June & Busker Busker songs, arranged from easy to challenging',
      points: [
        'Includes Cherry Blossom Ending, Yeosu Night Sea, Your Shampoo Scent in the Flowers and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, shuffle and 16th-note beats through real songs',
      ],
    },
  },
  // 마이클 잭슨 드럼 악보집
  '1b37d750-85f7-41f4-8826-300d608e48b5': {
    ko: {
      tagline: '마이클 잭슨 대표곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Billie Jean, Beat It, Smooth Criminal 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 셔플, 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 Michael Jackson songs, arranged from easy to challenging',
      points: [
        'Includes Billie Jean, Beat It, Smooth Criminal and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, shuffle and 16th-note beats through real songs',
      ],
    },
  },
  // 재즈 드럼 악보집 VOL.1
  '53c18e5f-8962-4d3c-ba99-be7702ca2630': {
    ko: {
      tagline: '스윙과 보사노바 명곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Take Five, Autumn Leaves, Fly Me To The Moon 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '라이드 스윙과 보사노바를 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 swing and bossa nova standards, arranged from easy to challenging',
      points: [
        'Includes Take Five, Autumn Leaves, Fly Me To The Moon and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn swing and bossa nova through real songs',
      ],
    },
  },
  // 재즈 드럼 악보집 VOL.2
  '35e4330b-a1ab-4aee-8578-0d999239357e': {
    ko: {
      tagline: '퓨전, 펑크, 재즈 팝 명곡 26곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Spain, Chameleon, Birdland 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '16분음표 그루브와 고스트 노트를 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '26 fusion, funk and jazz-pop classics, arranged from easy to challenging',
      points: [
        'Includes Spain, Chameleon, Birdland and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 16th-note grooves and ghost notes through real songs',
      ],
    },
  },
  // 브루노 마스 드럼 악보집
  'c0d3a7f1-06ed-4b50-b274-80eb3a7a887d': {
    ko: {
      tagline: '브루노 마스 노래 41곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Just the Way You Are, Uptown Funk, Die With A Smile 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '디스코, 펑크(Funk), 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '41 Bruno Mars songs, arranged from easy to challenging',
      points: [
        'Includes Just the Way You Are, Uptown Funk, Die With A Smile and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn disco, funk and 16th-note grooves through real songs',
      ],
    },
  },
  // 장범준·버스커 버스커 드럼 악보집 (65곡)
  'ffb71c91-076d-480d-a950-7a30de6e785b': {
    ko: {
      tagline: '장범준·버스커 버스커 노래 65곡을 쉬운 곡부터 한 곡씩',
      points: [
        '벚꽃 엔딩, 여수 밤바다, 흔들리는 꽃들 속에서 네 샴푸향이 느껴진거야 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 셔플, 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '65 Jang Beom June & Busker Busker songs, arranged from easy to challenging',
      points: [
        'Includes Cherry Blossom Ending, Yeosu Night Sea, Your Shampoo Scent in the Flowers and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, shuffle and 16th-note beats through real songs',
      ],
    },
  },
  // 마이클 잭슨 드럼 악보집 (49곡)
  '1fb25e34-9f7d-487e-9464-608424e2fa8e': {
    ko: {
      tagline: '마이클 잭슨 노래 49곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Billie Jean, Beat It, Smooth Criminal 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 셔플, 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '49 Michael Jackson songs, arranged from easy to challenging',
      points: [
        'Includes Billie Jean, Beat It, Smooth Criminal and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, shuffle and 16th-note beats through real songs',
      ],
    },
  },
  // 토토 드럼 악보집 (56곡)
  '2bf183e8-374c-4de1-ae67-0f614113f284': {
    ko: {
      tagline: '토토 노래 56곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Africa, Rosanna, Hold the Line 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 셔플, 16비트 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '56 Toto songs, arranged from easy to challenging',
      points: [
        'Includes Africa, Rosanna, Hold the Line and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, shuffle and 16th-note beats through real songs',
      ],
    },
  },
  // 그린데이 드럼 악보집 (72곡)
  '4dbe975b-b20c-4c87-a29d-1a12c13bce8d': {
    ko: {
      tagline: '그린데이 노래 72곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Basket Case, American Idiot, Boulevard of Broken Dreams 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '빠르고 힘 있는 펑크 록 드럼을 치고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '72 Green Day songs, arranged from easy to challenging',
      points: [
        'Includes Basket Case, American Idiot, Boulevard of Broken Dreams and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to play fast, powerful punk rock',
      ],
    },
  },
  // 콜드플레이 드럼 악보집 (58곡)
  'c7b601be-8ee2-40e6-aafb-6a3c9fe56d92': {
    ko: {
      tagline: '콜드플레이 노래 58곡을 쉬운 곡부터 한 곡씩',
      points: [
        'Viva La Vida, Yellow, Fix You 등 수록',
        '곡마다 연습할 곳 3군데와 치는 방법 정리',
        '8비트, 16비트, 12/8박자 리듬을 곡으로 익히고 싶은 분께 추천',
      ],
    },
    en: {
      tagline: '58 Coldplay songs, arranged from easy to challenging',
      points: [
        'Includes Viva La Vida, Yellow, Fix You and more',
        '3 practice spots with playing tips for every song',
        'For drummers who want to learn 8th-note, 16th-note and 12/8 beats through real songs',
      ],
    },
  },
};

export function getLessonBookHighlight(sheetId: string, language: string): HighlightText | null {
  const entry = LESSON_BOOK_HIGHLIGHTS[sheetId];
  if (!entry) return null;
  if (language === 'ko') return entry.ko;
  return TRANSLATED_HIGHLIGHTS[language]?.[sheetId] ?? entry.en;
}
