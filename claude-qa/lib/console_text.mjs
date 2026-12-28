// 「Failed to load resource」 콘솔 오류는 주소를 글에 담지 않는다 — 어느 파일이 안 열렸는지 같이 적는다(? 뒤는 지움).
export function withResourceUrl(text, url) {
  const t = String(text || '');
  if (!url || !/Failed to load resource/i.test(t)) return t.slice(0, 140);
  return (t.slice(0, 90) + ' ← ' + String(url).split(/[?#]/)[0].slice(0, 120));
}
