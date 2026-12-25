// 브라우저가 실제로 따르는 <meta> 정책만 보려고 <head> 부분만 떼어 낸다.
// 본문의 코드(문자열·textarea·script) 안에 적힌 <meta …> 글자는 정책이 아니다.
export function headPart(html) {
  let s = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const end = s.search(/<\/head\s*>|<body[\s>]/i);
  if (end >= 0) s = s.slice(0, end);
  return s.replace(/<(script|style|template|textarea|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
}

function metas(html) {
  return [...headPart(html).matchAll(/<meta\b[^>]*>/gi)].map(m => m[0]);
}
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : null;
};
export const hasHttpEquiv = (html, name) => metas(html).some(t => (attr(t, 'http-equiv') || '').toLowerCase() === name.toLowerCase() && (attr(t, 'content') || '') !== '');
export const hasMetaName = (html, name) => metas(html).some(t => (attr(t, 'name') || '').toLowerCase() === name.toLowerCase());
