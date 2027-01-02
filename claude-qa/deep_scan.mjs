// MedIT Claude QA — 심화 점검(100점): 보안 · 네트워크 · 데이터 저장소 · 유지보수.
// 화면 점검(run_qa.mjs, 100점)과 더해 「200점 기준」을 만든다. 근거와 기준은 claude-qa/DEEP-SCAN.md.
// 쓰는 법:  node claude-qa/deep_scan.mjs [--only T01,T08] [--out claude-qa/reports] [--map "https://공개/=http://localhost:8800/"]
// 필요: Node 22 (fetch 내장). 더 깔 것 없음.
// 읽기만 한다: GET 요청만 보내고, 양식 제출·로그인·결제는 하지 않는다. 쪽마다 파일은 최대 30개만 받는다.
// 찾은 비밀값 후보는 종류와 위치만 적고 글자는 한 자도 옮기지 않는다(공개 저장소).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasHttpEquiv, hasMetaName, charsetDeclared } from './lib/html_head.mjs';
import { pinned, referrerMetaValue, httpEquivContent, referrerVerdict, hstsVerdict, mixedFindings, cookieFindings, scriptCookieWrites, cspQuality, getFormFindings, fontDisplayFindings, corpBlocked, inlineHandlerFindings, preconnectFindings, persistFindings, metaCspOrderFindings, sandboxEscapeFindings, uncompressedAssets } from './lib/deep_rules.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = (opt('--only', '') || '').split(',').filter(Boolean);
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
const MAP = (opt('--map', '') || '').split(';').filter(Boolean).map(x => x.split('='));
const mapUrl = u => { for (const [a, b] of MAP) if (u.startsWith(a)) return b + u.slice(a.length); return u; };
// 사본(--map)으로 받은 주소를 원래 공개 주소로 되돌린다: 같은 사이트 판단·HTTPS 판단은 원래 주소로 한다
const unmapUrl = u => { for (const [a, b] of MAP) if (u.startsWith(b)) return a + u.slice(b.length); return u; };
const UA = 'Mozilla/5.0 (compatible; claude-qa-bot/1.0; +https://github.com/hyunjeongshin83/qa-tool)';
const MAX_ASSETS = 30;

function readCsv(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(x => x !== ''));
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

async function get(url, { asText = true } = {}) {
  const t0 = performance.now();
  try {
    const res = await fetch(mapUrl(url), { headers: { 'user-agent': UA, 'accept-encoding': 'gzip, br' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const ttfb = performance.now() - t0;
    const buf = Buffer.from(await res.arrayBuffer());
    return { ok: res.ok, status: res.status, url: res.url, redirected: res.redirected, headers: res.headers, ttfb, ms: performance.now() - t0, bytes: buf.length, text: asText ? buf.toString('utf8') : '' };
  } catch (e) { return { ok: false, status: 0, error: String(e.message || e).slice(0, 80), ttfb: performance.now() - t0, bytes: 0, text: '', headers: new Headers() }; }
}

// 비밀값 후보: 브라우저로 나가면 안 되는 것만 감점. 글자는 돌려주지 않고 종류만.
const SECRET = [
  // 앞이 글자·숫자·_·- 이면 키가 아님(task-…, desk-… 같은 이름이 sk- 를 품는 오탐을 막음)
  ['Anthropic 키', /(?<![A-Za-z0-9_-])sk-ant-[A-Za-z0-9_-]{20,}/g],
  ['OpenAI 키', /(?<![A-Za-z0-9_-])sk-(proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}/g],
  ['GitHub 토큰', /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}/g],
  ['Slack 토큰', /xox[abprs]-[A-Za-z0-9-]{20,}/g],
  ['개인 키', /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ['AWS 접근 키', /\bAKIA[0-9A-Z]{16}\b/g],
];
// 브라우저에 두는 게 보통인 공개용 키: 감점 없이 "확인"만.
const PUBLIC_KEY = [
  ['Google 웹 키(AIza)', /AIza[0-9A-Za-z_-]{35}/g],
];
// Supabase JWT 중 role 이 service_role 인 것만 감점(anon 은 공개용).
function jwtRoles(text) {
  const out = [];
  for (const m of text.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g)) {
    try { const p = JSON.parse(Buffer.from(m[0].split('.')[1], 'base64url').toString('utf8')); if (p && p.role) out.push(p.role); } catch {}
  }
  return out;
}

const PII_KEYS = /localStorage\.setItem\(\s*['"`][^'"`]*(patient|phone|tel|rrn|jumin|주민|환자|ssn|birth|address)[^'"`]*['"`]/gi;

function listAssets(html, base) {
  const out = [];
  const add = (u, kind, tag) => { try { const abs = new URL(u, base); out.push({ url: abs.href, kind, tag, same: abs.origin === new URL(base).origin, http: abs.protocol === 'http:' }); } catch {} };
  for (const m of html.matchAll(/<script\b([^>]*)>/gi)) { const a = m[1]; const s = /\bsrc=["']([^"']+)["']/i.exec(a); if (s) add(s[1], 'js', a); }
  for (const m of html.matchAll(/<link\b([^>]*)>/gi)) { const a = m[1]; if (/rel=["'][^"']*stylesheet/i.test(a)) { const h = /\bhref=["']([^"']+)["']/i.exec(a); if (h) add(h[1], 'css', a); } }
  for (const m of html.matchAll(/<(img|iframe|source|video|audio)\b[^>]*\bsrc=["']([^"']+)["']/gi)) add(m[2], m[1].toLowerCase(), '');
  return out;
}


async function scan(t) {
  const notes = []; const pen = { security: 0, network: 0, storage: 0, maintenance: 0 };
  const lost = []; const lose = (area, p, msg) => { pen[area] += p; notes.push(`${msg} −${p}`); lost.push({ area, p, msg }); };
  const info = []; const say = m => info.push(m);
  const page = await get(t.url);
  if (!page.ok) return { id: t.id, app: t.app, url: t.url, score: 0, parts: { security: 0, network: 0, storage: 0, maintenance: 0 }, notes: [`쪽을 못 받음(${page.status || page.error})`], info: [] };
  const h = page.headers; const html = page.text; const finalUrl = unmapUrl(page.url || t.url);
  // head 안의 진짜 <meta> 만 센다(본문 코드 문자열 속 글자는 정책이 아님)
  const meta = name => hasHttpEquiv(html, name);
  const metaName = name => hasMetaName(html, name);

  // ── 보안 40점
  if (!/^https:/i.test(t.url)) lose('security', 10, 'HTTPS 가 아니에요');
  else if (!/^https:/i.test(finalUrl)) lose('security', 10, `https 주소가 http 로 넘어가요 → ${finalUrl}`);
  if (!h.get('content-security-policy') && !meta('Content-Security-Policy')) lose('security', 6, '콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로');
  else for (const q of cspQuality([h.get('content-security-policy') || '', httpEquivContent(html, 'Content-Security-Policy') || ''])) lose('security', q.lose, q.msg);
  { const mo = metaCspOrderFindings(html); if (h.get('content-security-policy')) mo.before = []; // 헤더 정책이 있으면 앞의 것도 헤더가 다스림
    const n = Math.min(2, mo.before.length) + (mo.ignored.length ? 1 : 0);
    if (n) lose('security', Math.min(2, n), [mo.before.length ? `보안 정책(meta CSP) 앞에 있어 정책 밖에서 도는 것 ${mo.before.length}개(${[...new Set(mo.before)].join('·')}) — meta 정책을 <head> 맨 앞(charset 다음)으로` : '', mo.ignored.length ? `meta 정책에서는 ${mo.ignored.join('·')} 가 무시돼요(헤더로만 됨)` : ''].filter(Boolean).join(' · ')); }
  // 민감한 칸을 GET 양식으로 보내면 주소에 실림(CWE-598)
  { const gf = getFormFindings(html); if (gf.length) lose('security', Math.min(4, gf.length * 2), `민감한 칸(${gf.flatMap(f => f.fields).slice(0, 3).join('·')})을 GET 양식으로 보내 주소에 실려요 — method="post" 로`); }
  // 리퍼러: 있는지만이 아니라 값이 안전한지도 본다(<meta> 가 헤더보다 나중에 적용되므로 meta 값을 먼저)
  const refVal = referrerMetaValue(html) ?? h.get('referrer-policy');
  if (refVal === null || refVal === undefined) lose('security', 3, '리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin">');
  else { const v = referrerVerdict(refVal); if (v.lose) lose('security', v.lose, v.msg); }
  // HSTS: 1년 이상인지
  if (/^https:/i.test(finalUrl)) {
    const hv = hstsVerdict(h.get('strict-transport-security'));
    if (!hv) lose('security', 3, 'HSTS 헤더가 없어요(호스팅 설정)');
    else { if (hv.lose) lose('security', hv.lose, hv.msg); else say(`HSTS ${Math.round(hv.age / 86400)}일${hv.sub ? ' · includeSubDomains' : ''}${hv.pre ? ' · preload' : ''}`); }
  }
  if (!h.get('x-content-type-options')) say('X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)');
  const assets = listAssets(html, finalUrl);
  const extJs = assets.filter(a => a.kind === 'js' && !a.same);
  const noSri = extJs.filter(a => !/\bintegrity=/i.test(a.tag));
  if (noSri.length) lose('security', Math.min(6, noSri.length * 2), `밖에서 부르는 스크립트 ${noSri.length}개에 무결성(SRI) 표시가 없어요`);
  const blank = [...html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)].filter(m => !/rel=["'][^"']*(noopener|noreferrer)/i.test(m[0])).length;
  if (blank) lose('security', Math.min(3, blank), `새 창 링크 ${blank}개에 rel="noopener" 가 없어요`);

  // ── 네트워크 30점
  if (page.ttfb > 800) lose('network', Math.min(8, Math.round((page.ttfb - 800) / 200) + 2), `첫 응답이 ${Math.round(page.ttfb)}ms 예요(권장 800ms 이하)`);
  if (page.bytes > 200_000) lose('network', Math.min(5, Math.round((page.bytes - 200_000) / 100_000) + 1), `HTML 이 ${Math.round(page.bytes / 1024)}KB 예요(권장 200KB 이하)`);
  if (!/gzip|br|zstd/i.test(h.get('content-encoding') || '') && page.bytes > 10_000) lose('network', 4, 'HTML 이 압축되지 않고 와요');
  const same = assets.filter(a => a.same && (a.kind === 'js' || a.kind === 'css' || a.kind === 'img')).slice(0, MAX_ASSETS);
  let jsCss = 0, broken = [], noCache = 0, allText = html; const fetched = [];
  for (const a of same) {
    const r = await get(a.url, { asText: a.kind !== 'img' });
    if (!r.ok) { broken.push(`${a.kind} ${new URL(a.url).pathname} (${r.status || r.error})`); continue; }
    if (a.kind !== 'img') { jsCss += r.bytes; if (a.kind === 'js') allText += '\n' + r.text; fetched.push({ kind: a.kind, url: unmapUrl(r.url || a.url), text: r.text, bytes: r.bytes, encoding: r.headers.get('content-encoding') || '' }); }
    if (!r.headers.get('cache-control') && !r.headers.get('etag')) noCache++;
  }
  // 쪽 안 스크립트도 비밀값·저장소 검사에 넣는다
  if (jsCss > 500_000) lose('network', Math.min(5, Math.round((jsCss - 500_000) / 250_000) + 1), `같은 사이트 JS·CSS 가 ${Math.round(jsCss / 1024)}KB 예요(권장 500KB 이하)`);
  { const uc = uncompressedAssets(fetched); if (uc.length) lose('network', Math.min(3, uc.length), `압축(gzip·br) 없이 오는 JS·CSS ${uc.length}개: ${uc.slice(0, 2).map(u => { try { return new URL(u).pathname; } catch { return u; } }).join(' · ')} — 서버에서 글 파일 압축 켜기`); }
  if (noCache) lose('network', Math.min(4, noCache), `캐시 표시(cache-control·etag)가 없는 파일 ${noCache}개`);
  if (broken.length) lose('network', Math.min(8, broken.length * 2), `열리지 않는 파일 ${broken.length}개: ${broken.slice(0, 3).join(' · ')}`);
  // 다른 출처 JS·CSS 가 CORP 때문에 막히는지(헤더만 보면 됨, 6개까지)
  { // crossorigin 표시나 type=module 은 CORS 로 불려 CORP 에 막히지 않으니 뺀다(MDN: CORP 는 no-cors 요청을 막음)
    const ext = assets.filter(a => !a.same && (a.kind === 'js' || a.kind === 'css') && !/\scrossorigin\b/i.test(a.tag) && !/\stype\s*=\s*["']?module\b/i.test(a.tag)).slice(0, 6); const blocked = [];
    for (const a of ext) { const r = await get(a.url, { asText: false }); if (r.ok && corpBlocked(r.headers.get('cross-origin-resource-policy'), finalUrl, unmapUrl(r.url || a.url))) blocked.push(new URL(a.url).host + new URL(a.url).pathname.slice(0, 50)); }
    if (blocked.length) lose('network', Math.min(4, blocked.length * 2), `다른 출처 파일 ${blocked.length}개가 Cross-Origin-Resource-Policy 로 막혀 안 불려요: ${blocked.slice(0, 2).join(' · ')}`); }
  { const pc = preconnectFindings(html, finalUrl); if (pc.length) lose('network', Math.min(2, pc.length), pc.join(' · ')); }
  { const fd = fontDisplayFindings(html, fetched.filter(f => f.kind === 'css').map(f => f.text)); const n = fd.googleNoDisplay + fd.facesNoDisplay;
    if (n) lose('network', Math.min(2, n), `글꼴을 받는 동안 글이 안 보일 수 있어요 — Google Fonts 주소에 &display=swap, @font-face 에 font-display: swap (${n}곳)`); }
  // 혼합 콘텐츠: 브라우저가 막는 것(스크립트·스타일·iframe·srcset·fetch)은 2점, https 로 바꿔 주는 것(img·audio·video)은 1점
  if (/^https:/i.test(finalUrl)) {
    const csp = (h.get('content-security-policy') || '') + ';' + (httpEquivContent(html, 'Content-Security-Policy') || '');
    const mx = mixedFindings(html, finalUrl, csp);
    // 같은 사이트 JS·CSS 파일 속 http 주소도 센다(파일 주소 기준으로 풀어서)
    for (const f of fetched) { const r = mixedFindings(f.text, f.url, csp, f.kind); mx.block.push(...r.block); mx.up.push(...r.up); }
    const n = mx.block.length + mx.up.length;
    if (n && mx.upgrade) say(`http 로 부르는 것 ${n}개 — CSP upgrade-insecure-requests 로 https 로 바뀜(감점 없음)`);
    else if (n) lose('security', Math.min(6, mx.block.length * 2 + mx.up.length), `https 쪽에서 http 로 부르는 것: 브라우저가 막는 것 ${mx.block.length}개(${[...new Set(mx.block)].join('·') || '없음'}) · 바꿔 주는 것 ${mx.up.length}개`);
    if (mx.forms.length) lose('security', Math.min(3, mx.forms.length * 2), `http 주소로 보내는 양식 ${mx.forms.length}개 — 적은 내용이 암호 없이 가요`);
  }
  if (page.redirected) say(`주소가 한 번 넘어가요 → ${new URL(finalUrl).pathname}`);

  { const se = sandboxEscapeFindings(html, finalUrl, fetched.filter(f => f.kind === 'js').map(f => f.text)); const n = se.tags + se.dyn;
    if (n) lose('security', Math.min(2, n), `iframe sandbox 에 allow-scripts 와 allow-same-origin 을 함께 줘서 같은 출처 문서가 sandbox 를 스스로 뗄 수 있어요(${n}곳) — 둘 중 하나를 빼기`); }
  // ── 데이터 저장소 15점
  const found = [];
  // 진짜 키는 대문자·소문자·숫자가 섞여 있다. 소문자-하이픈 이름(css 클래스·주소 조각)은 빼고 센다
  // 대·소문자·숫자 섞임 검사는 sk- 로 시작하는 키에만 쓴다(AWS 키는 대문자, Slack 토큰은 소문자일 수 있음)
  const MIXED_CASE = new Set(['Anthropic 키', 'OpenAI 키']);
  const keyLike = v => /[A-Z]/.test(v) && /[a-z]/.test(v) && /\d/.test(v);
  for (const [name, re] of SECRET) { const n = (allText.match(re) || []).filter(v => !MIXED_CASE.has(name) || keyLike(v)).length; if (n) found.push(`${name} ${n}개`); }
  const roles = jwtRoles(allText);
  if (roles.includes('service_role')) found.push('Supabase 관리자 키(service_role) 1개 이상');
  if (found.length) lose('storage', 15, `브라우저로 나가면 안 되는 비밀값 후보: ${found.join(' · ')} — 글자는 보고서에 옮기지 않음, 바로 키를 바꾸고 서버로 옮길 것`);
  for (const [name, re] of PUBLIC_KEY) { const n = (allText.match(re) || []).length; if (n) say(`${name} ${n}개 — 공개용 키라 감점 없음. 쓰는 곳(도메인·API) 제한이 걸려 있는지 콘솔에서 확인`); }
  if (roles.some(r => r === 'anon')) say('Supabase 공개 키(anon) 있음 — 감점 없음. 표마다 접근 규칙(RLS)이 켜져 있어야 안전');
  const pii = [...allText.matchAll(PII_KEYS)].length;
  if (pii) lose('storage', Math.min(6, pii * 3), `브라우저 저장소에 개인정보로 보이는 이름의 값을 넣는 곳 ${pii}개`);
  const stores = ['localStorage', 'sessionStorage', 'indexedDB'].filter(k => allText.includes(k));
  if (stores.length) say(`브라우저 저장: ${stores.join(', ')}`);
  { const ps = persistFindings(allText);
    if ((ps.writes || ps.idb) && !ps.persist) lose('storage', 1, `기록을 브라우저에만 두는데(JSON 기록 쓰기 ${ps.writes}곳·IndexedDB ${ps.idb}곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요)`); }
  const backends = [['Supabase', /supabase\.co/], ['Firebase', /firebaseio\.com|firebaseapp\.com|firestore\.googleapis/], ['Google Apps Script', /script\.google\.com/], ['Netlify Functions', /\.netlify\/functions/]].filter(([, re]) => re.test(allText)).map(([n]) => n);
  if (backends.length) say(`밖 데이터 저장소: ${backends.join(', ')}`);
  const cookies = h.getSetCookie ? h.getSetCookie() : [];
  const ck = cookieFindings(cookies);
  if (ck.length) lose('storage', Math.min(4, ck.reduce((a, x) => a + x.lose, 0)), ck.map(x => x.msg).slice(0, 3).join(' · '));
  const jsCk = scriptCookieWrites(allText);
  if (jsCk) say(`스크립트가 SameSite·Secure 없이 쿠키를 쓰는 곳 ${jsCk}개(감점 없음, 로그인 값이면 서버 쿠키로)`);

  // ── 유지보수 15점
  { const ih = inlineHandlerFindings(html, [h.get('content-security-policy') || '', httpEquivContent(html, 'Content-Security-Policy') || '']);
    if (ih.blocked && ih.handlers) lose('maintenance', 2, `쪽 안 누르기 동작 속성(onclick 등) ${ih.handlers}개가 보안 정책에 막혀 새 브라우저 콘솔에 오류로 나와요 — addEventListener 로 옮기거나 <template> 안에`); }
  if (!/^\s*<!doctype html>/i.test(html)) lose('maintenance', 2, '<!DOCTYPE html> 이 맨 앞에 없어요');
  if (!/<html[^>]+\blang=/i.test(html)) lose('maintenance', 2, '<html lang> 이 없어요');
  if (!charsetDeclared(html, h.get('content-type'))) lose('maintenance', 1, '글자 인코딩을 일찍 알리지 않아요 — <head> 맨 앞에 <meta charset="utf-8"> (Lighthouse charset)');
  if (!metaName('viewport')) lose('maintenance', 3, '휴대폰 화면 설정(meta viewport)이 없어요');
  const unpinned = assets.filter(a => !a.same && (a.kind === 'js' || a.kind === 'css') && !pinned(a.url));
  if (unpinned.length) lose('maintenance', Math.min(6, unpinned.length * 2), `판이 고정 안 된 밖 파일 ${unpinned.length}개(@latest 등)`);
  const inlineJs = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].reduce((s, m) => s + m[1].length, 0);
  if (inlineJs > 150_000) lose('maintenance', 2, `쪽 안에 직접 쓴 스크립트가 ${Math.round(inlineJs / 1024)}KB 예요 — 나눠 두면 고치기 쉬워요`);
  if (/console\.log\(/.test(allText)) say('console.log 가 남아 있어요(감점 없음)');

  const cap = { security: 40, network: 30, storage: 15, maintenance: 15 };
  const parts = Object.fromEntries(Object.keys(cap).map(k => [k, Math.max(0, cap[k] - pen[k])]));
  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  return { id: t.id, app: t.app, url: t.url, score, parts, notes, lost, info, ttfb: Math.round(page.ttfb), html_kb: Math.round(page.bytes / 1024), jscss_kb: Math.round(jsCss / 1024), assets: same.length };
}

const targets = readCsv(path.join(HERE, 'db', 'targets.csv')).filter(t => !ONLY.length || ONLY.includes(t.id));
const results = [];
for (const t of targets) { const r = await scan(t); results.push(r); process.stdout.write(`${t.id} 심화 ${r.score}점\n`); }

// 화면 점검 점수(가장 낮은 폭)를 더해 200점 기준을 만든다
const uxBy = {};
try {
  const runs = readCsv(path.join(HERE, 'db', 'qa_runs.csv'));
  // 화면마다 가장 최근 실행의 가장 낮은 폭 점수
  const lastAt = {};
  for (const r of runs) { const id = r.target || r.id; if (!lastAt[id] || r.run_at > lastAt[id]) lastAt[id] = r.run_at; }
  for (const r of runs) { const id = r.target || r.id; if (r.run_at === lastAt[id] && r.score !== '') uxBy[id] = Math.min(uxBy[id] ?? 100, +r.score); }
} catch {}

fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', 'T');
const now = new Date().toISOString();
let md = `# 심화 점검(보안·네트워크·저장소·유지보수) ${now.slice(0, 16)}Z\n\n`;
md += '기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.\n\n';
md += '| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
for (const r of results) {
  const ux = uxBy[r.id]; const tot = ux === undefined ? '—' : ux + r.score;
  md += `| ${r.id} ${r.app} | ${tot} | ${ux ?? '—'} | ${r.score} | ${r.parts.security} | ${r.parts.network} | ${r.parts.storage} | ${r.parts.maintenance} | ${r.ttfb ?? '—'}ms | ${r.html_kb ?? '—'}KB | ${r.jscss_kb ?? '—'}KB |\n`;
}
md += '\n## 세부\n';
for (const r of results) {
  if (!r.notes.length && !r.info.length) continue;
  md += `\n### ${r.id} ${r.app}\n`;
  for (const n of r.notes) md += `- ${n}\n`;
  for (const n of r.info) md += `- (참고) ${n}\n`;
}
fs.writeFileSync(path.join(OUT, 'deep_latest.md'), md);
// 통합 100점(score_v3.mjs)이 감점 이유를 영역별로 읽는 파일
fs.writeFileSync(path.join(OUT, 'deep_latest.json'), JSON.stringify({ run_at: now, results: results.map(r => ({ id: r.id, parts: r.parts, lost: r.lost || [{ area: 'security', p: 40, msg: r.notes[0] || '쪽을 못 받음' }], info: r.info })) }, null, 1));
fs.writeFileSync(path.join(OUT, `deep_${stamp}.md`), md);
const csv = path.join(HERE, 'db', 'deep_runs.csv');
if (!fs.existsSync(csv)) fs.writeFileSync(csv, 'run_at,id,ux_score,deep_score,security,network,storage,maintenance,ttfb_ms,html_kb,jscss_kb,assets\n');
fs.appendFileSync(csv, results.map(r => [now, r.id, uxBy[r.id] ?? '', r.score, r.parts.security, r.parts.network, r.parts.storage, r.parts.maintenance, r.ttfb ?? '', r.html_kb ?? '', r.jscss_kb ?? '', r.assets ?? ''].join(',')).join('\n') + '\n');
console.log(`보고: ${path.join(OUT, 'deep_latest.md')}`);
