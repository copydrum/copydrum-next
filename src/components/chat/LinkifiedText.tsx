// 채팅 본문의 http(s) 주소를 눌러서 열 수 있는 링크로 바꾼다.
// 운영자·AI 메시지에만 쓴다 (고객이 보낸 주소는 그대로 글자로 둔다).
const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/g;
const TRAILING_PUNCTUATION = /[.,!?;:)\]}。、]+$/;

export default function LinkifiedText({ text, className }: { text: string | null; className?: string }) {
  if (!text) return null;
  return (
    <>
      {text.split(URL_PATTERN).map((part, i) => {
        if (i % 2 === 0) return part;
        const trailing = part.match(TRAILING_PUNCTUATION)?.[0] ?? '';
        const url = trailing ? part.slice(0, -trailing.length) : part;
        return (
          <span key={i}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={className ?? 'break-all font-medium text-indigo-600 underline underline-offset-2'}
            >
              {url}
            </a>
            {trailing}
          </span>
        );
      })}
    </>
  );
}
