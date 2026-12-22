/** 무료 악보를 받아 파일로 저장한다 (브라우저 전용). 받을 수 없으면 오류를 던진다. */
export async function downloadFreeSheet(sheetId: string, fileName: string) {
  const response = await fetch('/api/free-sheets/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sheetId }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.url) throw new Error(payload?.error || `HTTP ${response.status}`);

  const file = await fetch(payload.url);
  if (!file.ok) throw new Error(`HTTP ${file.status}`);
  const objectUrl = URL.createObjectURL(await file.blob());
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
