// 심화 점검의 보안·저장소 규칙 중, 값을 따져 봐야 하는 것만 모았다(시험하기 쉽게 순수 함수로).
// 근거는 claude-qa/DEEP-SCAN.md 「근거」(MDN Referrer-Policy·Strict-Transport-Security·Mixed content·Set-Cookie, 12/26 읽음).
import { headPart } from './html_head.mjs';

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : null;
};
// <head> 안 <meta name=…> 의 content 값을 문서 순서대로 모두(없으면 [])
export function metaContents(html, name) {
  return [...headPart(html).matchAll(/<meta\b[^>]*>/gi)].filter(m => (attr(m[0], 'name') || '').toLowerCase() === name.toLowerCase()).map(m => attr(m[0], 'content') ?? '');
}
// 하나만 필요할 때: 마지막 것(없으면 null)
export function metaContent(html, name) { const a = metaContents(html, name); return a.length ? a[a.length - 1] : null; }
// 리퍼러 <meta> 가 여러 개면 브라우저는 태그가 들어올 때마다 정책을 바꾼다 → 알아듣는 마지막 값을 쓰도록 순서대로 이어 붙인다
// (HTML 표준 meta referrer 처리, referrerVerdict 가 알아듣는 마지막 값을 고름)
export function referrerMetaValue(html) { const a = metaContents(html, 'referrer'); return a.length ? a.join(',') : null; }
export function httpEquivContent(html, name) {
  for (const m of headPart(html).matchAll(/<meta\b[^>]*>/gi)) {
    if ((attr(m[0], 'http-equiv') || '').toLowerCase() === name.toLowerCase()) return attr(m[0], 'content') ?? '';
  }
  return null;
}

const REF_OK = new Set(['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin', 'origin', 'origin-when-cross-origin']);
// 리퍼러 정책 값. 여러 값이면 브라우저는 알아듣는 마지막 값을 쓴다.
// 돌려주는 것: { lose, msg } (lose 0 이면 통과). 값이 없으면 null.
export function referrerVerdict(value) {
  if (value === null || value === undefined) return null;
  const vals = String(value).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  const known = vals.filter(v => REF_OK.has(v) || v === 'unsafe-url' || v === 'no-referrer-when-downgrade');
  const v = known[known.length - 1];
  if (!v) return { lose: 1, msg: `리퍼러 정책 값 "${String(value).slice(0, 40)}" 을 브라우저가 몰라서 기본값으로 돌아가요` };
  if (v === 'unsafe-url') return { lose: 3, msg: '리퍼러 정책이 unsafe-url 이에요 — 쪽 주소 전체(경로·검색어)가 http 쪽까지 나가요' };
  if (v === 'no-referrer-when-downgrade') return { lose: 2, msg: '리퍼러 정책이 no-referrer-when-downgrade 예요 — 다른 사이트로 쪽 주소 전체가 나가요(옛 기본값)' };
  return { lose: 0, msg: '' };
}

// HSTS 헤더 값. 1년(31536000초) 미만이면 감점. includeSubDomains·preload 는 참고.
export function hstsVerdict(value) {
  if (!value) return null;
  const m = /max-age\s*=\s*"?(\d+)/i.exec(value);
  const age = m ? +m[1] : 0;
  const sub = /includesubdomains/i.test(value), pre = /preload/i.test(value);
  if (!m) return { lose: 3, age, sub, pre, msg: 'HSTS 헤더에 max-age 가 없어요(브라우저가 무시해요)' };
  if (age === 0) return { lose: 3, age, sub, pre, msg: 'HSTS max-age=0 이에요 — HSTS 를 끄는 값이에요' };
  if (age < 31536000) return { lose: 2, age, sub, pre, msg: `HSTS 기간이 ${Math.round(age / 86400)}일이에요(권장 1년 이상)` };
  return { lose: 0, age, sub, pre, msg: '' };
}

// https 쪽에서 http 로 부르는 것. 브라우저가 막는 것(blockable)과 https 로 바꿔 주는 것(upgradable)을 나눈다.
// CSP 에 upgrade-insecure-requests 가 있으면 둘 다 https 로 바뀌므로 감점하지 않는다.
// kind: 'html'(쪽), 'js'(같은 사이트 스크립트 파일: fetch 류만), 'css'(스타일 파일: url()·글꼴만). base 는 그 파일 주소.
export function mixedFindings(html, base, csp = '', kind = 'html') {
  const isHttp = u => { try { return new URL(u, base).protocol === 'http:'; } catch { return false; } };
  const block = [], up = [], forms = [];
  const H = kind === 'html', J = kind === 'html' || kind === 'js', C = kind === 'html' || kind === 'css';
  if (!H) html = String(html || '');
  if (H) for (const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)) if (isHttp(m[1])) block.push('script');
  if (H) for (const m of html.matchAll(/<link\b([^>]*)>/gi)) { const h = /\bhref=["']([^"']+)["']/i.exec(m[1]); if (h && /rel=["'][^"']*(stylesheet|preload|modulepreload|icon|manifest)/i.test(m[1]) && isHttp(h[1])) block.push('link'); }
  if (H) for (const m of html.matchAll(/<(iframe|object|embed)\b[^>]*\b(?:src|data)=["']([^"']+)["']/gi)) if (isHttp(m[2])) block.push(m[1].toLowerCase());
  if (H) for (const m of html.matchAll(/\bsrcset=["']([^"']+)["']/gi)) if (m[1].split(',').some(p => isHttp(p.trim().split(/\s+/)[0]))) block.push('srcset');
  if (C) for (const m of html.matchAll(/@font-face[^}]*url\(\s*["']?(http:[^"')]+)/gi)) block.push('font');
  if (J) for (const m of html.matchAll(/\b(?:fetch|EventSource|WebSocket)\(\s*["'`](http:\/\/[^"'`]+)/g)) if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(m[1])) block.push('fetch');
  if (H) for (const m of html.matchAll(/<(img|audio|video|source)\b[^>]*\bsrc=["']([^"']+)["']/gi)) if (isHttp(m[2])) {
    // 숫자 IP 주소는 바꿔 주지 않고 막는다
    try { if (/^\d+\.\d+\.\d+\.\d+$/.test(new URL(m[2], base).hostname)) { block.push(m[1].toLowerCase()); continue; } } catch {}
    up.push(m[1].toLowerCase());
  }
  if (C) for (const m of html.matchAll(/url\(\s*["']?(http:[^"')]+)/gi)) if (!/@font-face[^}]*$/i.test(html.slice(Math.max(0, m.index - 200), m.index))) up.push('css-image');
  if (H) for (const m of html.matchAll(/<form\b[^>]*\baction=["']([^"']+)["']/gi)) if (isHttp(m[1])) forms.push('form');
  const upgrade = /upgrade-insecure-requests/i.test(csp || '');
  return { block, up, forms, upgrade };
}

// Set-Cookie 목록 따지기. 돌려주는 것: [{ lose, msg }]
export function cookieFindings(list) {
  const out = [];
  for (const c of list || []) {
    const name = (c.split('=')[0] || '').trim();
    const secure = /;\s*secure\b/i.test(c), http = /;\s*httponly\b/i.test(c);
    const ss = (/;\s*samesite\s*=\s*(\w+)/i.exec(c) || [])[1]?.toLowerCase();
    if (ss === 'none' && !secure) out.push({ lose: 2, msg: `쿠키 ${name}: SameSite=None 인데 Secure 가 없어요(브라우저가 거부해요)` });
    else if (!secure || !ss) out.push({ lose: 2, msg: `쿠키 ${name}: ${[!secure && 'Secure', !ss && 'SameSite'].filter(Boolean).join('·')} 가 빠졌어요` });
    if (/sess|sid|token|auth|login/i.test(name) && !http) out.push({ lose: 2, msg: `쿠키 ${name}: 로그인 쿠키로 보이는데 HttpOnly 가 없어요(스크립트가 읽을 수 있어요)` });
    if (/^__Host-/.test(name) && (!secure || /;\s*domain\s*=/i.test(c) || !/;\s*path\s*=\s*\/\s*(;|$)/i.test(c))) out.push({ lose: 1, msg: `쿠키 ${name}: __Host- 이름 규칙(Secure·Path=/·Domain 없음)을 어겨서 브라우저가 거부해요` });
    if (/^__Secure-/.test(name) && !secure) out.push({ lose: 1, msg: `쿠키 ${name}: __Secure- 이름인데 Secure 가 없어요` });
  }
  return out;
}

// 스크립트가 document.cookie 로 직접 쿠키를 만들면서 SameSite·Secure 를 안 붙이는 곳
export function scriptCookieWrites(text) {
  return [...String(text).matchAll(/document\.cookie\s*=\s*([^\n]{0,200})/g)].filter(m => !/samesite/i.test(m[1]) || !/secure/i.test(m[1])).length;
}

// CDN 주소에 판(버전)이 박혀 있는지. @latest 나 판 없는 주소는 업데이트가 몰래 들어온다.
export function pinned(u) {
  // CDN 주소에 판(버전)이 박혀 있는지. @latest 나 판 없는 주소는 업데이트가 몰래 들어온다.
  if (/@latest\b|\/latest\//i.test(u)) return false;
  // @1.2.3 · @v1.3.9(GitHub 태그) · /1.2.3/ 모두 판이 박힌 것
  if (/(cdn\.jsdelivr\.net|unpkg\.com|esm\.sh|cdnjs\.cloudflare\.com)/i.test(u)) return /@v?\d|\/v?\d+\.\d+/.test(u);
  return true;
}

// CSP 품질(web.dev Strict CSP): 있는지만이 아니라 스크립트를 실제로 막는지 본다.
// 여러 정책(헤더+meta)이 있으면 모두 지켜야 하므로, 항목마다 가장 엄격한 쪽으로 본다(하나라도 막으면 막힘).
export function cspQuality(policies) {
  // 헤더가 여러 개면 Headers.get() 이 쉼표로 이어 붙이므로 쉼표로 다시 나눈다(CSP 값 안에는 쉼표가 없음)
  const list = (Array.isArray(policies) ? policies : [policies]).flatMap(p => (p || '').split(',')).filter(p => p && p.trim());
  if (!list.length) return [];
  const dir = (p, n) => { const d = p.split(';').map(x => x.trim()).find(x => x.toLowerCase().startsWith(n + ' ') || x.toLowerCase() === n); return d === undefined ? null : d.slice(n.length).trim().toLowerCase(); };
  const out = [];
  const scripts = list.map(p => dir(p, 'script-src') ?? dir(p, 'default-src'));
  if (scripts.every(s => s === null)) out.push({ lose: 2, msg: 'CSP 에 script-src(또는 default-src)가 없어 스크립트를 막지 못해요' });
  else {
    const weak = s => s !== null && /'unsafe-inline'/.test(s) && !/'(nonce|sha256|sha384|sha512)-/.test(s);
    const known = scripts.filter(s => s !== null);
    if (known.every(weak)) out.push({ lose: 2, msg: "CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로" });
    if (known.every(s => /'unsafe-eval'/.test(s))) out.push({ lose: 1, msg: "CSP script-src 가 'unsafe-eval' 을 허용해요" });
  }
  const objOk = list.some(p => { const o = dir(p, 'object-src') ?? dir(p, 'default-src'); return o !== null && /^'none'$/.test(o); });
  if (!objOk) out.push({ lose: 1, msg: "CSP 에 object-src 'none' 이 없어요" });
  if (!list.some(p => dir(p, 'base-uri') !== null)) out.push({ lose: 1, msg: "CSP 에 base-uri 가 없어요 — 'self' 나 'none'" });
  return out;
}

// CWE-598: 민감한 값(비밀번호·이메일·전화 등)을 GET 양식으로 보내면 주소(쿼리)에 실려 방문 기록·서버 기록·Referer 로 샌다.
// method 가 없거나 get 이고 action 이 실제 주소인 양식 안에 민감한 칸이 있으면 센다(JS 로만 처리하는 action 없는 양식은 뺌).
export function getFormFindings(html) {
  const out = [];
  const forms = String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, '').matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi);
  // 속성 이름은 앞이 공백·시작일 때만(data-method 같은 이름의 꼬리를 잡지 않게)
  const attr = (a, n) => { const m = (' ' + a).match(new RegExp('[\\s/]' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null; };
  const has = (a, n) => new RegExp('(^|[\\s/])' + n + '(\\s*=|[\\s/>]|$)', 'i').test(' ' + a);
  for (const [, fa, body0] of forms) {
    // disabled fieldset 안의 칸은 보내지지 않음(legend 안은 예외지만 단순하게 통째로 뺌)
    const body = body0.replace(/<fieldset\b([^>]*)>[\s\S]*?<\/fieldset>/gi, (m, a) => has(a, 'disabled') ? '' : m);
    const method = (attr(fa, 'method') || 'get').toLowerCase();
    const action = (attr(fa, 'action') || '').trim();
    if (method !== 'get' || !action || action === '#' || /^javascript:/i.test(action)) continue;
    const fields = [];
    for (const [, ia] of body.matchAll(/<input\b([^>]*)>/gi)) {
      const type = (attr(ia, 'type') || 'text').toLowerCase(); const nm = (attr(ia, 'name') || '') + ' ' + (attr(ia, 'id') || '') + ' ' + (attr(ia, 'autocomplete') || '');
      if (!attr(ia, 'name') || has(ia, 'disabled')) continue; // 이름 없는 칸·disabled 칸은 보내지지 않음
      if (['password', 'email', 'tel'].includes(type) || /pass|pwd|e-?mail|phone|mobile|\btel\b|ssn|card|cc-|주민|전화|휴대/i.test(nm)) fields.push(attr(ia, 'name'));
    }
    if (fields.length) out.push({ action, fields });
  }
  return out;
}

// 글꼴 표시(MDN font-display): 기본값 auto 는 글꼴을 받는 동안 글을 「안 보이게」 둘 수 있다.
// Google Fonts 주소에 display= 가 없거나, 쪽 안·같은 사이트 CSS 의 @font-face 에 font-display 가 없으면 센다.
export function fontDisplayFindings(html, cssTexts = []) {
  const h = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const gf = [...h.matchAll(/<link\b[^>]*href\s*=\s*["']?(https:\/\/fonts\.googleapis\.com\/css2?\?[^"'\s>]+)/gi)].map(m => m[1].replace(/&amp;/g, '&'))
    .filter(u => !/[?&]display=/.test(u));
  // CSS 주석은 브라우저가 쓰지 않으니 지우고 본다
  const styles = [...h.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).concat(cssTexts).map(c => String(c || '').replace(/\/\*[\s\S]*?\*\//g, ''));
  let faces = 0, gfImport = 0;
  for (const css of styles) {
    for (const [, body] of css.matchAll(/@font-face\s*\{([^}]*)\}/gi)) if (!/font-display\s*:/i.test(body)) faces++;
    // CSS 안 @import 로 부르는 Google Fonts 도(가져온 CSS 는 따로 받지 않으므로 여기서 봄)
    for (const [, u] of css.matchAll(/@import\s+(?:url\(\s*)?["']?(https:\/\/fonts\.googleapis\.com\/css2?\?[^"')\s;]+)/gi)) if (!/[?&]display=/.test(u)) gfImport++;
  }
  return { googleNoDisplay: gf.length + gfImport, facesNoDisplay: faces };
}

// 다른 출처 파일의 Cross-Origin-Resource-Policy(MDN): same-origin·same-site 면 브라우저가 이 쪽에서 쓰지 못하게 막는다
// (콘솔: ERR_BLOCKED_BY_RESPONSE.NotSameOrigin). 사이트는 공개 접미사(Public Suffix List) 기준: 여러 사람이 나눠 쓰는
// 호스팅(github.io 등)은 그 아래 한 칸까지가 한 사이트. 전체 목록 대신 흔한 것만 둔다.
const SHARED_SUFFIX = ['github.io', 'gitlab.io', 'netlify.app', 'vercel.app', 'pages.dev', 'web.app', 'firebaseapp.com', 'herokuapp.com', 'onrender.com', 'glitch.me', 'surge.sh', 'blogspot.com',
  'co.kr', 'or.kr', 'ac.kr', 'go.kr', 'ne.kr', 're.kr', 'pe.kr', 'co.jp', 'ne.jp', 'or.jp', 'ac.jp', 'co.uk', 'org.uk', 'ac.uk', 'com.au', 'com.cn', 'com.br'];
export function siteOf(host) {
  const h = String(host || '').toLowerCase().replace(/\.$/, '');
  const suf = SHARED_SUFFIX.filter(x => h === x || h.endsWith('.' + x)).sort((a, b) => b.length - a.length)[0];
  const p = h.split('.').filter(Boolean);
  const n = suf ? suf.split('.').length + 1 : 2;
  return p.slice(-n).join('.');
}
export function corpBlocked(corp, pageUrl, assetUrl) {
  const v = String(corp || '').trim().toLowerCase();
  if (!v || v === 'cross-origin') return false;
  let a, b; try { a = new URL(pageUrl); b = new URL(assetUrl); } catch { return false; }
  if (v === 'same-origin') return a.origin !== b.origin;
  if (v === 'same-site') return a.protocol !== b.protocol || siteOf(a.hostname) !== siteOf(b.hostname);
  return false;
}

// 쪽 안 누르기 동작 속성(onclick 등)이 보안 정책(CSP)에 막히는지 (MDN script-src-attr: script-src-attr → script-src → default-src 순으로 봄).
// 해시·nonce·'strict-dynamic' 이 있으면 'unsafe-inline' 은 무시되고, 해시·nonce 는 속성을 허용하지 않는다('unsafe-hashes' 가 있을 때만 해시로 허용).
// 새 크로미움·파이어폭스는 막힌 속성마다 콘솔에 정책 위반을 남긴다(12/28 NPCC 117건). <template> 안·주석·스크립트 글은 세지 않는다.
export function inlineHandlerFindings(html, policies) {
  const list = (Array.isArray(policies) ? policies : [policies]).flatMap(p => (p || '').split(',')).filter(p => p && p.trim());
  if (!list.length) return { handlers: 0, blocked: false };
  const dir = (p, n) => { const d = p.split(';').map(x => x.trim()).find(x => x.toLowerCase().startsWith(n + ' ') || x.toLowerCase() === n); return d === undefined ? null : d.slice(n.length).trim(); };
  const blockedBy = s => {
    if (s === null) return false;
    if (/'unsafe-hashes'/i.test(s)) return false; // 해시로 일부 허용 — 여기서는 따지지 않음
    if (!/'unsafe-inline'/i.test(s)) return true;
    return /'(nonce-|sha256-|sha384-|sha512-)|'strict-dynamic'/i.test(s);
  };
  const blocked = list.some(p => blockedBy(dir(p, 'script-src-attr') ?? dir(p, 'script-src') ?? dir(p, 'default-src')));
  const body = String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1>').replace(/<(textarea|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, '<$1$2>')  // 글 내용만 빼고 여는 태그의 속성(onload 등)은 남긴다;
  // <template> 은 안에 <template> 이 또 있을 수 있어 깊이를 세며 뺀다
  let out = '', depth = 0, last = 0;
  for (const m of body.matchAll(/<(\/?)template\b[^>]*>/gi)) {
    if (!m[1]) { if (depth === 0) out += body.slice(last, m.index); depth++; }
    else if (depth > 0) { depth--; if (depth === 0) last = m.index + m[0].length; }
  }
  const visible = depth > 0 ? out : out + body.slice(last);
  let handlers = 0;
  // 따옴표 안의 > 나 " onclick=" 같은 글에 속지 않게 속성을 따옴표째 읽는다
  const ATTR = `\\s+([^\\s"'>\\/=]+)(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'>]+))?`;
  const TAG = new RegExp(`<[a-zA-Z][^\\s/>]*((?:${ATTR}|\\s*\\/)*)\\s*\\/?>`, 'g');
  for (const t of visible.matchAll(TAG)) for (const a of t[1].matchAll(new RegExp(ATTR, 'g'))) if (/^on[a-z]+$/i.test(a[1]) && /=/.test(a[0])) handlers++;
  return { handlers, blocked };
}

// 브라우저가 실행·불러오지 않는 부분(주석, 스크립트 글, <template> 안 — 겹쳐도 깊이로)을 뺀 HTML
export function stripInertHtml(html) {
  const body = String(html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1>');
  let out = '', depth = 0, last = 0;
  for (const m of body.matchAll(/<(\/?)template\b[^>]*>/gi)) {
    if (!m[1]) { if (depth === 0) out += body.slice(last, m.index); depth++; }
    else if (depth > 0) { depth--; if (depth === 0) last = m.index + m[0].length; }
  }
  return depth > 0 ? out : out + body.slice(last);
}

// 다른 사이트 연결 미리 열기(web.dev preconnect-and-dns-prefetch): Google Fonts 글꼴 파일은 fonts.gstatic.com 에서 오므로
// <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> 이 있어야 DNS·연결·암호화를 미리 끝낸다(글꼴은 crossorigin 없으면 DNS 만).
// 미리 열기가 너무 많거나(5곳 이상) 자기 사이트를 미리 열면 쓸모없거나 다른 자원을 늦춘다.
export function preconnectFindings(html, pageUrl) {
  const h = stripInertHtml(html);
  const links = [...h.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]);
  const attr = (t, n) => { const m = t.match(new RegExp('\\s' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null; };
  const rels = t => (attr(t, 'rel') || '').toLowerCase().split(/\s+/);
  const pre = links.filter(t => rels(t).includes('preconnect'));
  const origin = u => { try { return new URL(u, pageUrl).origin; } catch { return ''; } };
  const out = [];
  const usesGF = links.some(t => rels(t).includes('stylesheet') && /^https:\/\/fonts\.googleapis\.com\//i.test(attr(t, 'href') || '')) || [...h.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].some(m => /@import\s+(?:url\(\s*)?["']?https:\/\/fonts\.googleapis\.com\//i.test(m[1].replace(/\/\*[\s\S]*?\*\//g, '')));
  if (usesGF) {
    const g = pre.filter(t => origin(attr(t, 'href') || '') === 'https://fonts.gstatic.com');
    if (!g.length) out.push('Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
    else if (!g.some(t => /\scrossorigin\b/i.test(t))) out.push('fonts.gstatic.com 미리 열기에 crossorigin 이 없어 DNS 만 미리 해요');
  }
  if (pre.length >= 5) out.push(`미리 열기(preconnect)가 ${pre.length}곳이라 다른 자원을 늦출 수 있어요 — 꼭 필요한 곳만, 나머지는 dns-prefetch`);
  const self = origin(pageUrl);
  if (self && pre.some(t => origin(attr(t, 'href') || '') === self)) out.push('자기 사이트를 미리 열고 있어요(쓸모없음)');
  return out;
}

// 브라우저에만 두는 기록이 지워지지 않게(MDN Storage quotas and eviction criteria, 12/29 읽음):
// 기본(best-effort) 저장은 저장 공간이 모자라면 오래 안 쓴 사이트부터 통째로 지워진다. navigator.storage.persist() 로
// 지속 저장을 받으면 사용자가 직접 지울 때만 지워진다. 파이어폭스는 묻는 창을 띄우니 첫 기록을 저장한 뒤 부르는 게 좋다.
// 설정값(언어·테마) 같은 짧은 글자는 빼고, JSON 으로 묶은 기록을 localStorage 에 쓰거나 IndexedDB 를 여는 곳만 센다.
export function persistFindings(text) {
  const js = String(text || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  // setItem( 의 괄호가 닫히는 데까지만 인자로 본다(따옴표 안 괄호는 세지 않음, 세미콜론 없는 코드도 다음 문장으로 넘어가지 않게)
  const args = from => { let d = 1, q = '', i = from; for (; i < js.length && i < from + 4000; i++) { const c = js[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
      if (c === '"' || c === "'" || c === '`') q = c; else if (c === '(') d++; else if (c === ')' && --d === 0) break; }
    return js.slice(from, i); };
  let writes = 0;
  for (const m of js.matchAll(/(\b\w+\s*\.\s*)?setItem\s*\(/g)) {
    if (/^sessionStorage\b/.test((m[1] || '').trim())) continue;
    if (/JSON\s*\.\s*stringify\s*\(/.test(args(m.index + m[0].length))) writes++;
  }
  const idb = (js.match(/\bindexedDB\s*\.\s*open\s*\(/g) || []).length;
  const persist = /\bstorage\s*\.\s*persist\s*\(/.test(js);
  return { writes, idb, persist };
}

// <meta http-equiv="Content-Security-Policy"> 의 위치와 무시되는 지시어(W3C CSP3 §3.3, 12/29 읽음):
// "policies in meta elements are not applied to content which precedes them" — 그 앞에 있는 스크립트·스타일·미리 불러오기는 정책 밖이다.
// meta 로 준 정책에서는 report-uri·frame-ancestors·sandbox 가 무시된다(넣어도 효과 없음).
export function metaCspOrderFindings(html) {
  const s = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const attrOf = (t, n) => { const m = t.match(new RegExp('\\s' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '').trim() : null; };
  const isJs = t => { const ty = (attrOf(t, 'type') || '').toLowerCase(); return !ty || ty === 'module' || /^(text|application)\/(x-)?(java|ecma)script$/.test(ty); };
  const before = [], policies = []; let seen = false;
  // 스크립트·스타일 글을 통째로 먼저 건너뛰므로 그 안의 '<body' 같은 글자에서 head 가 끝난 것으로 보지 않는다
  for (const m of s.matchAll(/<(script|style|template|textarea|noscript)\b([^>]*)>[\s\S]*?<\/\1\s*>|<(meta|link)\b[^>]*>|<\/head\s*>|<body[\s>]/gi)) {
    if (!m[1] && !m[3]) break;   // head 끝
    const tag = (m[1] || m[3]).toLowerCase(), open = m[1] ? `<${m[1]}${m[2]}>` : m[0];
    if (tag === 'meta') { if ((attrOf(open, 'http-equiv') || '').toLowerCase() === 'content-security-policy' && (attrOf(open, 'content') || '')) { seen = true; policies.push(attrOf(open, 'content')); } continue; }
    if (seen) continue;
    if (tag === 'script' && isJs(open)) before.push(attrOf(open, 'src') ? '밖 스크립트' : '쪽 안 스크립트');
    else if (tag === 'style') before.push('쪽 안 스타일');
    else if (tag === 'link') { const rel = (attrOf(open, 'rel') || '').toLowerCase().split(/\s+/); if (rel.some(r => r === 'stylesheet' || r === 'preload' || r === 'modulepreload')) before.push('불러오는 link'); }
  }
  if (!seen) return { before: [], ignored: [] };
  // meta 정책이 여러 개면 모두 본다(어느 것에 있든 무시됨)
  const names = new Set(policies.flatMap(c => c.split(';').map(d => d.trim().split(/\s+/)[0].toLowerCase()).filter(Boolean)));
  const ignored = ['report-uri', 'frame-ancestors', 'sandbox'].filter(n => names.has(n));
  return { before, ignored };
}

// iframe sandbox 에 allow-scripts 와 allow-same-origin 을 함께 주면, 같은 출처 문서는 스스로 sandbox 를 떼어 낼 수 있다
// (MDN <iframe>, 12/30 읽음: "strongly discouraged … no more secure than not using the sandbox attribute at all").
// 같은 출처로 보는 것: src 없음·srcdoc·about:blank·같은 출처 주소. 스크립트에서 setAttribute('sandbox', …)·.sandbox = … 로 주는 것도 센다.
export function sandboxEscapeFindings(html, pageUrl, scripts = []) {
  const both = v => { const t = String(v || '').toLowerCase().split(/\s+/); return t.includes('allow-scripts') && t.includes('allow-same-origin'); };
  const attrOf = (t, n) => { const m = t.match(new RegExp('\\s' + n + '(?:\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+)))?(?=[\\s>/])', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null; };
  let origin = ''; try { origin = new URL(pageUrl).origin; } catch {}
  const sameOrigin = t => { const sd = attrOf(t, 'srcdoc'); if (sd !== null) return true; const src = (attrOf(t, 'src') || '').trim(); if (!src || /^about:blank$/i.test(src)) return true; try { return new URL(src, pageUrl).origin === origin; } catch { return false; } };
  let tags = 0;
  // 따옴표 안의 > (srcdoc 의 HTML 등)에서 태그가 끝난 것으로 보지 않는다
  for (const m of stripInertHtml(html).matchAll(/<iframe\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) { const sb = attrOf(m[0], 'sandbox'); if (sb !== null && both(sb) && sameOrigin(m[0])) tags++; }
  // 스크립트 글(쪽 안 <script> 와 같은 사이트 JS) — 주석은 빼고 본다
  // 주석과 <template> 안(겹쳐도 깊이로)의 스크립트는 실행되지 않으니 뺀다
  const live = (() => { const b = String(html || '').replace(/<!--[\s\S]*?-->/g, ''); let out = '', d = 0, last = 0;
    for (const m of b.matchAll(/<(\/?)template\b[^>]*>/gi)) { if (!m[1]) { if (d === 0) out += b.slice(last, m.index); d++; } else if (d > 0) { d--; if (d === 0) last = m.index + m[0].length; } }
    return d > 0 ? out : out + b.slice(last); })();
  const texts = [...[...live.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]), ...scripts];
  let dyn = 0;
  for (const raw of texts) {
    const js = String(raw || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    for (const m of js.matchAll(/setAttribute\s*\(\s*['"`]sandbox['"`]\s*,\s*(['"`])([^'"`]*)\1|\.sandbox\s*=\s*(['"`])([^'"`]*)\3/g)) if (both(m[2] ?? m[4])) dyn++;
  }
  return { tags, dyn };
}

// 같은 사이트 JS·CSS 가 압축(gzip·br·zstd) 없이 오는지(web.dev·Lighthouse "Enable text compression", 12/30 읽음).
// Lighthouse 처럼 1.4KB(1400바이트) 이하 파일은 줄어도 이득이 작아 뺀다. 그림·글꼴은 이미 압축된 형식이라 보지 않는다.
export function uncompressedAssets(list) {
  return (list || []).filter(a => (a.kind === 'js' || a.kind === 'css') && a.bytes > 1400 && !/\b(gzip|br|zstd|deflate)\b/i.test(a.encoding || '')).map(a => a.url);
}
