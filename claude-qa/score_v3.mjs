// MedIT Claude QA — 통합 100점 기준 v3
// 화면 쓰임새·접근성·성능·보안·네트워크·저장소·유지보수를 한 장 100점으로 합친다.
// 기준과 근거: claude-qa/SCORE-V3.md   (v1 = 화면 100점, v2 = 화면 100 + 심화 100 = 200점)
// 쓰는 법: run_qa.mjs, deep_scan.mjs 다음에  node claude-qa/score_v3.mjs [--only T01] [--map "공개주소=사본주소"]
// 읽기만 한다: 양식을 보내거나 로그인하거나 단추를 눌러 무언가를 바꾸지 않는다.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { stripInertHtml } from './lib/deep_rules.mjs';
import { RISKY, inpFromEntries, pageCollectTargets, pageFocusCheck, focusRules, pageReflowCheck, SPACING_CSS, pageClipScan, newlyClipped, layoutRules, pageMotionScan, motionRules, pageAuthCheck, authRules, pageLoginOpeners } from './lib/interact.mjs';

export const RUBRIC = 'v3.8'; // v3.8(1/2): 붙여넣기 막기·열자마자 권한 묻기 더함. // v3.7(1/1): 12/30~1/1 에 더한 검사(압축·DOM 크기·큰 그림·WebP·LCP 발견·뒤로 가기 캐시·없앨 예정 기능)를 묶어 판을 올림. v3.1: 한글 글꼴(Noto CJK)·성능 세 번 잰 가운데 값. v3.2: 단추를 눌러 INP 재기 + Tab 초점 가림·보임(WCAG 2.2). v3.3: 320px 리플로(1.4.10)·글자 간격(1.4.12). v3.4: 움직임 줄이기에서도 도는 움직임(2.2.2). v3.5: 비밀번호 칸 붙여넣기·자동 채움(3.3.8). v3.6: 단추로 여는 로그인 창까지
const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = (opt('--only', '') || '').split(',').filter(Boolean);
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
const MAP = (opt('--map', '') || '').split(';').filter(Boolean).map(x => x.split('='));
const mapUrl = u => { for (const [a, b] of MAP) if (u.startsWith(a)) return b + u.slice(a.length); return u; };

// ── 배점(합 100)
export const CAP = { a11y: 25, ux: 15, perf: 20, security: 20, network: 10, storage: 5, maintenance: 5 };
export const AREA_KO = { a11y: '접근성', ux: '화면 쓰임새', perf: '성능', security: '보안', network: '네트워크', storage: '저장소', maintenance: '유지보수' };

// 접근성: axe-core 의 WCAG 2.0·2.1·2.2 A·AA 규칙. 어긴 규칙 하나마다(같은 규칙은 한 번만) 무게만큼 깎는다.
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
export const IMPACT = { critical: 5, serious: 3, moderate: 2, minor: 1 };
export function a11yScore(rules) {
  const lost = rules.map(r => ({ area: 'a11y', p: IMPACT[r.impact] || 1, msg: `${r.id}(${r.impact || '?'}) ${r.nodes}곳${r.names && r.names.length ? ': ' + r.names.join(' · ') : ''}` }));
  return { score: Math.max(0, CAP.a11y - lost.reduce((s, x) => s + x.p, 0)), lost };
}

// 성능: Core Web Vitals 의 '좋음' 기준(web.dev) — LCP ≤2.5초, CLS ≤0.1, INP ≤200ms.
// v3.2: 위험하지 않은 단추를 실제로 눌러 INP 를 잰다(Event Timing). 잰 값이 있으면 TBT 3 + INP 3(500ms 이하는 web.dev 의 '개선 필요'라 절반).
// 누를 단추가 없어 INP 를 못 재면 예전처럼 대리 지표 TBT 에 6점.
// LCP·CLS·TBT 는 기준의 1.6배 안이면 절반(우리 선택). 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 잰다.
export function perfScore({ lcp, cls, tbt, inp, lcpLazy, lcpFind, domNodes, bigImgs, oldFmt, bfBlock }) {
  const lost = [];
  const part = (name, v, good, max, unit) => {
    if (v == null || Number.isNaN(v)) { lost.push({ area: 'perf', p: max, msg: `${name}을 못 잼` }); return 0; }
    if (v <= good) return max;
    const half = v <= good * 1.6; const got = half ? Math.floor(max / 2) : 0;
    lost.push({ area: 'perf', p: max - got, msg: `${name} ${unit(v)} (좋음 ${unit(good)} 이하)` });
    return got;
  };
  const ms = v => Math.round(v) + 'ms';
  let s = part('LCP', lcp, 2500, 8, v => (v / 1000).toFixed(1) + '초') + part('CLS', cls, 0.1, 6, v => v.toFixed(2));
  if (inp == null || Number.isNaN(inp)) s += part('TBT', tbt, 200, 6, ms);
  else {
    s += part('TBT', tbt, 200, 3, ms);
    if (inp <= 200) s += 3;
    else { const got = inp <= 500 ? 1 : 0; s += got; lost.push({ area: 'perf', p: 3 - got, msg: `INP(눌러서 반응까지) ${ms(inp)} (좋음 200ms 이하)` }); }
  }
  // 첫 화면 가장 큰 그림(LCP)을 loading="lazy" 로 늦게 불러오면 LCP 가 늦어진다(web.dev lcp-lazy-loading: 중간값 13~15% 늦음)
  if (lcpLazy && s > 0) { s -= 1; lost.push({ area: 'perf', p: 1, msg: '첫 화면 가장 큰 그림(LCP)에 loading="lazy" 가 있어 늦게 불러와요 — 첫 화면 그림은 lazy 를 빼고 fetchpriority="high"' }); }
  // LCP 그림 발견(Chrome LCP request discovery): fetchpriority=high 이고, 처음 HTML 에서 찾을 수 있어야 한다. lazy 와 합쳐 1점까지.
  else if (lcpFind && lcpFind.length && s > 0) { s -= 1; lost.push({ area: 'perf', p: 1, msg: `첫 화면 가장 큰 그림(LCP)이 늦게 발견돼요: ${lcpFind.join(' · ')}` }); }
  // body 아래 요소가 너무 많으면 스타일·배치 계산이 늘어 느려진다(Lighthouse dom-size: 800개 넘으면 경고, 1,400개 넘으면 오류)
  if (domNodes != null && domNodes > DOM_MAX && s > 0) { s -= 1; lost.push({ area: 'perf', p: 1, msg: `쪽 요소가 ${domNodes}개예요(권장 ${DOM_MAX}개 이하) — 숨긴 화면은 열 때 그리기` }); }
  // 보이는 크기(× 화소 밀도)보다 훨씬 큰 그림을 받으면 4KiB 넘게 헛되이 받는다(Lighthouse uses-responsive-images)
  if (bigImgs && bigImgs.length && s > 0) { s -= 1; lost.push({ area: 'perf', p: 1, msg: `보이는 크기보다 큰 그림 ${bigImgs.length}개: ${bigImgs.slice(0, 2).map(b => `${b.src}(${b.nat}→${b.shown}, ${b.kb}KB 헛받음)`).join(' · ')} — 화면에 맞는 크기(srcset)로` }); }
  // JPEG·PNG 를 WebP 로 바꾸면 8KiB 넘게 줄어드는 그림(Lighthouse modern-image-formats)
  if (oldFmt && oldFmt.length && s > 0) { s -= 1; const kb = oldFmt.reduce((t, x) => t + x.kb, 0); lost.push({ area: 'perf', p: 1, msg: `WebP 로 바꾸면 줄어드는 그림 ${oldFmt.length}개(모두 ${kb}KB): ${oldFmt.slice(0, 2).map(b => `${b.src} −${b.kb}KB`).join(' · ')} — WebP·AVIF 로` }); }
  // 뒤로 가기 캐시(bfcache)를 막는 쪽은 뒤로·앞으로 갈 때 다시 불러온다(Lighthouse bf-cache). 쪽이 고칠 수 있는 까닭만 센다.
  if (bfBlock && bfBlock.length && s > 0) { s -= 1; lost.push({ area: 'perf', p: 1, msg: `뒤로 가기 캐시를 못 써요: ${bfBlock.slice(0, 3).join(' · ')} — 뒤로 갈 때 다시 불러옴` }); }
  return { score: s, lost };
}

// 뒤로 가기 캐시 시험: 쪽을 연 뒤 다른 쪽(chrome://terms)으로 갔다가 뒤로 와서, 캐시를 못 쓴 까닭을 받는다(Lighthouse 와 같은 방법).
// 쪽이 고칠 수 있는 까닭(PageSupportNeeded)만 돌려준다. 시험을 못 했으면 null.
export function bfReasons(ev) {
  if (!ev) return [];
  return (ev.notRestoredExplanations || []).filter(x => x.type === 'PageSupportNeeded').map(x => x.reason);
}

// 크롬 DevTools 문제(Audits.issueAdded) 가운데 없앨 예정인 기능(DeprecationIssue)의 종류만 겹치지 않게 돌려준다.
export function depTypes(issues) {
  const out = [];
  for (const i of issues || []) {
    if (i.code !== 'DeprecationIssue') continue;
    const d = (i.details && i.details.deprecationIssueDetails) || {};
    const src = (d.sourceCodeLocation && d.sourceCodeLocation.url) || '';
    if (/^(chrome|devtools|chrome-extension):/.test(src)) continue;
    const t = d.type || 'Unknown'; if (!out.includes(t)) out.push(t);
  }
  return out;
}

// 쪽 안에서 돈다: 같은 사이트 JPEG·PNG·BMP 를 캔버스로 WebP(품질 0.85)로 다시 만들어 줄어드는 양을 잰다.
// 다른 사이트 그림은 캔버스로 읽을 수 없어 뺀다. 오래 걸리지 않게 20개·15초까지만.
export async function pageOldFormatImages() {
  const out = []; const t0 = Date.now(); const seen = new Set();
  for (const i of document.images) {
    if (out.length >= 20 || Date.now() - t0 > 15000) break;
    if (!i.complete || !i.naturalWidth) continue;
    const src = i.currentSrc || i.src; if (!src || seen.has(src)) continue; seen.add(src);
    let u; try { u = new URL(src); } catch { continue; }
    if (u.origin !== location.origin || !/\.(jpe?g|png|bmp)$/i.test(u.pathname)) continue;
    const e = performance.getEntriesByName(src)[0]; const bytes = e ? (e.encodedBodySize || e.transferSize || 0) : 0; if (bytes < 8192) continue;
    // 다시 받기·다시 만들기가 길어져도 15초를 넘지 않게, 남은 시간이 다 되면 그때까지 모은 것만 돌려준다
    const left = 15000 - (Date.now() - t0); if (left <= 0) break;
    const late = new Promise(r => setTimeout(() => r('late'), left));
    try {
      const t = new Image(); t.src = src;
      if (await Promise.race([t.decode().then(() => 'ok'), late]) === 'late') break;
      const c = document.createElement('canvas'); c.width = t.naturalWidth; c.height = t.naturalHeight;
      c.getContext('2d').drawImage(t, 0, 0);
      const blob = await Promise.race([new Promise(r => c.toBlob(r, 'image/webp', 0.85)), late]);
      if (blob === 'late') break;
      if (!blob || blob.type !== 'image/webp') continue;
      const save = bytes - blob.size;
      if (save > 8192) out.push({ src: u.pathname.split('/').pop().slice(0, 40), kb: Math.round(save / 1024) });
    } catch { continue; }
  }
  return out.sort((a, b) => b.kb - a.kb);
}

// 쪽 안에서 돈다: 그림마다 받은 크기와 보이는 크기(× devicePixelRatio)를 견줘, 헛받은 양이 4KiB 넘는 것만 고른다
export async function pageBigImages() {
  const d = window.devicePixelRatio || 1; const out = [];
  for (const i of document.images) {
    if (!i.complete || !i.naturalWidth) continue;
    const r = i.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const src = i.currentSrc || i.src; if (!src || src.startsWith('data:')) continue;
    // 벡터(SVG)는 화소 수와 바이트가 비례하지 않아 뺀다
    if (/\.svgz?(?:[?#]|$)/i.test(src)) continue;
    // srcset 으로 고른 그림은 naturalWidth 가 밀도로 나뉜 값이라, 같은 파일을 srcset 없이 다시 읽어 실제 화소를 잰다
    let w = i.naturalWidth, h = i.naturalHeight;
    if (i.srcset || (i.parentElement && i.parentElement.tagName === 'PICTURE')) {
      try { const t = new Image(); t.src = src; const ok = await Promise.race([t.decode().then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]); if (!ok) continue; w = t.naturalWidth; h = t.naturalHeight; } catch { continue; }
    }
    const have = w * h;
    const need = Math.min(have, Math.ceil(r.width * d) * Math.ceil(r.height * d)); if (have <= need) continue;
    const e = performance.getEntriesByName(src)[0]; const bytes = e ? (e.encodedBodySize || e.transferSize || 0) : 0; if (!bytes) continue;
    const wasted = bytes * (1 - need / have);
    if (wasted > 4096) out.push({ src: src.split('?')[0].split('/').pop().slice(0, 40), nat: w + 'x' + h, shown: Math.round(r.width) + 'x' + Math.round(r.height), kb: Math.round(wasted / 1024) });
  }
  return out.sort((a, b) => b.kb - a.kb);
}

// LCP 그림 주소가 처음 받은 HTML 의 실제 그림 표시(<img src/srcset>, <source srcset>, <link rel=preload as=image href/imagesrcset>)에 있는지.
// 스크립트·JSON·주석·template 안에만 있으면 브라우저가 미리 찾지 못하므로 없는 것으로 본다. 주소를 모르면 판단하지 않는다(null).
export function lcpInHtml(url, html, pageUrl) {
  if (!url || !html) return null;
  let want; try { want = new URL(url); } catch { return null; }
  const h = stripInertHtml(html).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const attr = (t, n) => { const m = t.match(new RegExp('\\s' + n + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null; };
  const urls = [];
  const fromSet = v => (v || '').split(',').map(x => x.trim().split(/\s+/)[0]).filter(Boolean);
  for (const [t] of h.matchAll(/<img\b[^>]*>/gi)) { const a = attr(t, 'src'); if (a) urls.push(a); urls.push(...fromSet(attr(t, 'srcset'))); }
  for (const [t] of h.matchAll(/<source\b[^>]*>/gi)) urls.push(...fromSet(attr(t, 'srcset')));
  for (const [t] of h.matchAll(/<link\b[^>]*>/gi)) {
    if (!/(^|\s)preload(\s|$)/i.test(attr(t, 'rel') || '') || (attr(t, 'as') || '').toLowerCase() !== 'image') continue;
    const a = attr(t, 'href'); if (a) urls.push(a); urls.push(...fromSet(attr(t, 'imagesrcset')));
  }
  const base = pageUrl || url;
  return urls.some(u => { try { const x = new URL(u.replace(/&amp;/g, '&'), base); return x.origin === want.origin && x.pathname === want.pathname; } catch { return false; } });
}

export const DOM_MAX = 1400;
// 쪽 안에서 돈다: body 아래 요소 수(Lighthouse 처럼 body 안만 셈)
// 쪽 안에서 돈다: 원래 비율과 다르게 늘어나 보이는 그림(Lighthouse image-aspect-ratio 와 같은 셈, 어긋남 2px 이상).
// CSS 바탕 그림·SVG·5px 이하 그림·안 보이는 그림·object-fit 이 fill 이 아닌 그림은 뺀다.
export function pageBadAspect() {
  const out = [];
  for (const i of document.images) {
    if (!i.complete || !i.naturalWidth || !i.naturalHeight || i.naturalWidth <= 5 || i.naturalHeight <= 5) continue;
    const src = i.currentSrc || i.src || ''; if (/\.svgz?(?:[?#]|$)/i.test(src) || /^data:image\/svg/i.test(src)) continue;
    const cs = getComputedStyle(i); if ((cs.objectFit || 'fill') !== 'fill') continue;
    // 숨긴 그림(visibility·opacity 0·display 없음)은 보이지 않으니 뺀다
    if (i.checkVisibility && !i.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const px = k => parseFloat(cs[k]) || 0;
    // 돌리기·늘리기(transform) 전의 놓인 크기로 잰다(clientWidth 는 테두리를 빼고 안쪽 여백은 넣음)
    const w = i.clientWidth - px('paddingLeft') - px('paddingRight');
    const h = i.clientHeight - px('paddingTop') - px('paddingBottom');
    if (w <= 5 || h <= 5) continue;
    const a = i.naturalWidth / i.naturalHeight, th = w / a, tw = h * a;
    const ok = th < tw ? Math.abs(th - h) < 2 : Math.abs(tw - w) < 2;
    // 파일 이름은 보고서(Markdown)에 그대로 들어가므로 링크·서식 글자를 뺀다
    if (!ok) out.push({ src: src.split('/').pop().split('?')[0].replace(/[\[\]()<>`*_|\\!]/g, '').slice(0, 40), nat: `${i.naturalWidth}x${i.naturalHeight}`, shown: `${Math.round(w)}x${Math.round(h)}` });
    if (out.length >= 20) break;
  }
  return out;
}

// 쪽을 열자마자(사용자가 누르기 전) 위치·알림 권한을 묻는지 본다(Lighthouse geolocation-on-start·notification-on-start).
// 문서가 만들어지기 전에 넣어 원래 함수를 부르지 않고(창을 띄우지 않고) 거절한 것처럼 돌려준다. 누른 뒤 부른 것은 세지 않는다. 틀(iframe) 안에서 부른 것도 센다.
export function permHook() {
  // 기록은 점검 쪽(Node)으로 바로 보낸다: 쪽 스크립트가 지우거나 다른 쪽으로 넘어가도(새로 고침·이동) 남는다. 틀 안도 같은 길.
  const send = window.__qaPermRec; if (typeof send !== 'function') return;
  // 누른 뒤 1초 안의 요청은 뺀다. 자동 이동에도 브라우저가 userActivation 을 켜 두므로 그것 대신 실제 입력 이벤트로 본다.
  let gest = 0; ['pointerdown', 'mousedown', 'keydown', 'touchstart', 'click'].forEach(t => addEventListener(t, e => { if (e.isTrusted) gest = Date.now(); }, true));
  const rec = (api) => { try { if (Date.now() - gest < 1000) return; send(api); } catch {} };
  let ok = true;
  const put = (o, k, v) => { try { Object.defineProperty(o, k, { configurable: true, value: v }); if (o[k] !== v) ok = false; } catch { ok = false; } };
  const g = navigator.geolocation;
  if (g) {
    const deny = (err) => { if (typeof err === 'function') setTimeout(() => { try { err({ code: 1, message: 'denied', PERMISSION_DENIED: 1 }); } catch {} }, 0); };
    put(g, 'getCurrentPosition', function (s, err) { rec('위치'); deny(err); });
    put(g, 'watchPosition', function (s, err) { rec('위치'); deny(err); return 0; });
  }
  if (window.Notification) put(Notification, 'requestPermission', function (cb) { rec('알림'); if (typeof cb === 'function') setTimeout(() => { try { cb('default'); } catch {} }, 0); return Promise.resolve('default'); });
  if (window.top === window) { try { send(ok ? '__ok' : '__fail'); } catch {} }
}
// 점검 쪽에서 받은 기록을 고른다: 본 쪽 장치가 한 번도 안 깔렸거나 실패했으면 「못 잼」(null).
export function permFrom(recs) { if (!recs.includes('__ok') || recs.includes('__fail')) return null; return [...new Set(recs.filter(x => x === '위치' || x === '알림'))]; }

// 쪽 안에서 돈다: 글을 붙여넣지 못하게 막은 입력칸(Lighthouse paste-preventing-inputs). 붙여넣기를 흉내 내 막히는지 본다.
// 비밀번호 칸은 접근 가능한 인증 검사가 따로 보므로 뺀다. 읽기 전용·꺼진 칸·글을 쓰지 않는 칸은 뺀다. 최대 40칸.
export function pagePasteBlocked() {
  const out = []; let n = 0;
  for (const el of document.querySelectorAll('input, textarea')) {
    const t = (el.getAttribute('type') || 'text').toLowerCase();
    if (el.readOnly || el.matches(':disabled') || el.closest('[inert]') || /^(hidden|password|checkbox|radio|file|button|submit|reset|image|range|color)$/.test(t)) continue;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (++n > 40) break;
    let blocked = false;
    try { const dt = new DataTransfer(); dt.setData('text/plain', 'x'); const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); el.dispatchEvent(ev); blocked = ev.defaultPrevented; } catch { continue; }
    if (blocked) out.push(String(el.getAttribute('aria-label') || el.name || el.id || el.getAttribute('placeholder') || t).replace(/\s+/g, ' ').replace(/[\[\]()<>`*_|\\!#]/g, '').trim().slice(0, 30));
  }
  return out;
}

export function pageDomNodes() { return document.body ? document.body.getElementsByTagName('*').length + 1 : null; }

// 보안: 심화 점검 보안(40점)을 14점으로 줄이고, OWASP Secure Headers 권장 헤더 4가지 6점을 더한다.
// 이 헤더들은 응답 헤더로만 된다(<meta> 로는 안 됨). 호스팅이 헤더를 못 바꾸면 감점은 남고, 고칠 길을 적는다.
export function headerScore(h) {
  const get = k => (h[k] || '').toLowerCase();
  const lost = [];
  if (get('x-content-type-options') !== 'nosniff') lost.push({ area: 'security', p: 2, msg: 'X-Content-Type-Options: nosniff 헤더 없음' });
  // 값까지 본다: frame-ancestors * 나 COOP unsafe-none 처럼 막지 않는 값은 점수를 주지 않는다
  const faVal = (get('content-security-policy').split(';').map(x => x.trim()).find(x => x.startsWith('frame-ancestors')) || '').replace(/^frame-ancestors\s*/, '');
  const fa = faVal !== '' && !/(^|\s)\*(\s|$)|(^|\s)(https?:|https?:\/\/\*)(\s|$)/.test(faVal);
  const xfo = /^(deny|sameorigin)$/.test(get('x-frame-options').trim());
  if (!fa && !xfo) lost.push({ area: 'security', p: 2, msg: '다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음' });
  const pp = get('permissions-policy');
  const ppOk = /=\s*\(\s*(self)?\s*\)/.test(pp); // 적어도 한 기능을 () 또는 (self) 로 막아야 함
  if (!ppOk) lost.push({ area: 'security', p: 1, msg: pp ? 'Permissions-Policy 가 아무 기능도 막지 않아요' : 'Permissions-Policy 헤더 없음' });
  const coop = get('cross-origin-opener-policy').split(';')[0].trim();
  if (!/^same-origin(-allow-popups)?$/.test(coop)) lost.push({ area: 'security', p: 1, msg: coop ? `Cross-Origin-Opener-Policy 값이 막지 않아요(${coop})` : 'Cross-Origin-Opener-Policy 헤더 없음' });
  return { score: 6 - lost.reduce((s, x) => s + x.p, 0), lost };
}

export const PERF_RUNS = 5; // Lighthouse variability.md: 5번 잰 가운데 값이 1번보다 두 배 안정적
export const median = xs => { const a = xs.filter(x => x != null && !Number.isNaN(x)).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
// 회차마다 나온 목록(그림 찾기 같은 것)을 합친다: 잰 회차의 절반 넘게 찾았을 때만 처음 찾은 회차의 목록, 아니면 빈 목록. 한 번도 못 쟀으면 null.
export const majorityList = (vs, k) => { const m = vs.filter(v => v && Array.isArray(v[k])); if (!m.length) return null; const hit = m.filter(v => v[k].length); return hit.length * 2 > m.length ? hit[0][k] : []; };
export const medianVitals = vs => ({ lcp: median(vs.map(v => v && v.lcp)), cls: median(vs.map(v => v && v.cls)), tbt: median(vs.map(v => v && v.tbt)), inp: median(vs.map(v => v && v.inp)), pressed: (vs.find(v => v && v.pressed) || {}).pressed || [],
  // LCP 요소가 lazy 로 불린 회차가 잰 회차의 절반을 넘으면 그렇다고 본다
  domNodes: median(vs.map(v => v && v.domNodes)),
  bigImgs: majorityList(vs, 'bigImgs'),
  // 늘어난 그림: 잰 회차의 절반 넘게 찾았을 때만, 처음 찾은 회차의 목록을 쓴다. 한 번도 못 쟀으면 null(못 잼)
  badAspect: majorityList(vs, 'badAspect'),
  oldFmt: majorityList(vs, 'oldFmt'),
  // 분모는 LCP 를 잰 모든 회차(그림이 아닌 회차도 넣음), 분자만 그림·lazy 아님·문제 있음으로 센다
  lcpFind: (() => { const all = vs.filter(v => v && v.lcpEl); const r = all.filter(v => v.lcpEl.tag === 'IMG' && !v.lcpEl.lazy); if (!r.length) return null; const out = [];
    if (r.filter(v => v.lcpEl.high === false).length * 2 > all.length) out.push('fetchpriority="high" 가 없어요');
    if (r.filter(v => v.lcpEl.inHtml === false).length * 2 > all.length) out.push('처음 받은 HTML 에 그림 주소가 없어요(스크립트가 나중에 넣음) — <img> 나 preload 로');
    return out; })(),
  lcpLazy: (() => { const r = vs.filter(v => v && v.lcpEl); return r.length > 0 && r.filter(v => v.lcpEl.lazy).length * 2 > r.length; })() });

const scale = (v, from, to) => Math.round((v / from) * to * 10) / 10;

export function combine({ uxScore, uxNames, axeRules, vitals, headers, deep }) {
  const parts = {}; const lost = [];
  // 화면 쓰임새: 화면 점검(가장 낮은 폭) 100점을 15점으로
  parts.ux = uxScore == null ? 0 : scale(uxScore, 100, CAP.ux);
  if (uxScore == null) lost.push({ area: 'ux', p: CAP.ux, msg: '화면 점검 결과 없음' });
  else if (uxScore < 100) lost.push({ area: 'ux', p: Math.round((CAP.ux - parts.ux) * 10) / 10, msg: `화면 점검 ${uxScore}점: ${uxNames || ''}`.trim() });
  // 접근성 검사 도구가 못 돌았으면 0점이 아니라 「못 잼」: 그 25점은 빼고 나머지를 100점으로 환산한다
  const a = a11yScore(axeRules || []); parts.a11y = axeRules ? a.score : null;
  if (axeRules) lost.push(...a.lost); else lost.push({ area: 'a11y', p: 0, msg: `접근성 검사를 못 돌림 — 못 잼(나머지 ${100 - CAP.a11y}점을 100점으로 환산)` });
  // 원래 비율과 다르게 늘어나 보이는 그림이 있으면 화면 쓰임새 1점(Lighthouse image-aspect-ratio)
  // 붙여넣기를 막은 입력칸이 있으면 화면 쓰임새 1점(Lighthouse paste-preventing-inputs)
  const pb = (vitals && vitals.pasteBlocked) || [];
  if (pb.length) { const cut = Math.min(1, Math.max(0, parts.ux || 0)); parts.ux = Math.round(((parts.ux || 0) - cut) * 10) / 10; lost.push({ area: 'ux', p: Math.round(cut * 10) / 10, msg: `붙여넣기를 막은 입력칸 ${pb.length}개: ${pb.slice(0, 3).join(' · ')} — paste 막는 코드를 빼요` }); }
  // 쪽을 열자마자 위치·알림 권한을 물으면 화면 쓰임새 1점(Lighthouse geolocation-on-start·notification-on-start)
  const po = (vitals && vitals.permOnLoad) || [];
  if (po.length) { const cut = Math.min(1, Math.max(0, parts.ux || 0)); parts.ux = Math.round(((parts.ux || 0) - cut) * 10) / 10; lost.push({ area: 'ux', p: Math.round(cut * 10) / 10, msg: `쪽을 열자마자 ${po.join('·')} 권한을 물음 — 사용자가 단추를 누른 뒤에 물어요` }); }
  if (vitals && vitals.permUnmeasured) lost.push({ area: 'ux', p: 0, msg: '권한 요청 검사를 못 돌림 — 못 잼(감점 없음)' });
  if (vitals && vitals.pasteUnmeasured) lost.push({ area: 'ux', p: 0, msg: '붙여넣기 검사를 못 돌림 — 못 잼(감점 없음)' });
  const ba = (vitals && vitals.badAspect) || [];
  if (vitals && vitals.lcp != null && vitals.badAspect === null) lost.push({ area: 'ux', p: 0, msg: '그림 비율 검사를 못 돌림 — 못 잼(감점 없음)' });
  if (ba.length && parts.ux > 0) { const cut = Math.min(1, parts.ux); parts.ux = Math.round((parts.ux - cut) * 10) / 10; lost.push({ area: 'ux', p: Math.round(cut * 10) / 10, msg: `원래 비율과 다르게 늘어난 그림 ${ba.length}개: ${ba.slice(0, 2).map(b => `${b.src}(${b.nat}→${b.shown})`).join(' · ')} — width·height 를 비율대로 쓰거나 object-fit` }); }
  const p = perfScore(vitals || {}); parts.perf = p.score; lost.push(...p.lost);
  const hs = headerScore(headers || {});
  const d = deep || { parts: { security: 0, network: 0, storage: 0, maintenance: 0 }, lost: [{ area: 'security', p: 40, msg: '심화 점검 결과 없음' }] };
  parts.security = Math.round((scale(d.parts.security, 40, 14) + hs.score) * 10) / 10;
  parts.network = scale(d.parts.network, 30, CAP.network);
  parts.storage = scale(d.parts.storage, 15, CAP.storage);
  parts.maintenance = scale(d.parts.maintenance, 15, CAP.maintenance);
  // 크롬이 없앨 예정인 옛 기능을 쓰면(Lighthouse deprecations) 유지보수 1점: 그 기능이 빠지는 날 쪽이 깨진다
  const dep = (vitals && vitals.dep) || [];
  if (vitals && vitals.depUnmeasured) lost.push({ area: 'maintenance', p: 0, msg: '없앨 예정 기능 검사를 못 돌림 — 못 잼(감점 없음)' });
  if (dep.length && parts.maintenance > 0) { const cut = Math.min(1, parts.maintenance); parts.maintenance = Math.round((parts.maintenance - cut) * 10) / 10; lost.push({ area: 'maintenance', p: Math.round(cut * 10) / 10, msg: `크롬이 없앨 예정인 기능을 써요: ${dep.slice(0, 3).join(' · ')} — 그 기능이 빠지면 고장` }); }
  const ratio = { security: 14 / 40, network: 10 / 30, storage: 5 / 15, maintenance: 5 / 15 };
  for (const x of d.lost || []) lost.push({ area: x.area, p: Math.round(x.p * (ratio[x.area] || 1) * 10) / 10, msg: x.msg });
  lost.push(...hs.lost);
  const sum = Object.values(parts).reduce((s, v) => s + (v ?? 0), 0);
  const total = Math.round(parts.a11y == null ? sum * 100 / (100 - CAP.a11y) : sum);
  return { total, parts, lost, unmeasured: parts.a11y == null ? ['a11y'] : [] };
}

// ── 아래는 실제 실행(시험에서 불러올 때는 돌지 않음)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

function readCsv(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(x => x !== ''));
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

async function measurePage(browser, url) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MedIT-ClaudeQA');
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluateOnNewDocument(() => {
    window.__v = { lcp: null, cls: 0, tbt: 0, fcp: null };
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__v.lcp = e.renderTime || e.loadTime || e.startTime; const el = e.element; window.__v.lcpEl = el ? { tag: el.tagName, lazy: el.tagName === 'IMG' && (el.getAttribute('loading') || '').toLowerCase() === 'lazy', url: e.url || '', high: el.tagName === 'IMG' && ((el.getAttribute('fetchpriority') || '').toLowerCase() === 'high' || [...document.querySelectorAll('link[rel~="preload"][as="image"]')].some(l => (l.getAttribute('fetchpriority') || '').toLowerCase() === 'high' && (l.href === e.url || (l.imageSrcset || '').includes((e.url || '').split('/').pop() || '\u0000')))) } : null; } }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__v.fcp = e.startTime; }).observe({ type: 'paint', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (window.__v.fcp != null && e.startTime >= window.__v.fcp) window.__v.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true }); } catch {}
    window.__ev = [];
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ev.push({ interactionId: e.interactionId, duration: e.duration, name: e.name }); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ev.push({ interactionId: e.interactionId || 1, duration: e.duration, name: e.name }); }).observe({ type: 'first-input', buffered: true }); } catch {}
  });
  let headers = {}; let vitals = {}; let err = '';
  try {
    const resp = await page.goto(mapUrl(url), { waitUntil: 'load', timeout: 60000 });
    headers = resp ? resp.headers() : {};
    let firstHtml = ''; try { firstHtml = resp ? await resp.text() : ''; } catch {}
    await new Promise(r => setTimeout(r, 5000));
    vitals = await page.evaluate(() => window.__v);
    // LCP 그림 주소가 처음 받은 HTML 에 있는지(스크립트가 나중에 넣으면 늦게 발견됨)
    try { if (vitals && vitals.lcpEl && vitals.lcpEl.tag === 'IMG') vitals.lcpEl.inHtml = lcpInHtml(vitals.lcpEl.url, firstHtml, resp && resp.url()); } catch {}
    try { vitals.domNodes = await page.evaluate(pageDomNodes); } catch {}
    try { vitals.bigImgs = await page.evaluate(pageBigImages); } catch {}
    try { vitals.badAspect = await page.evaluate(pageBadAspect); } catch {}
    try { vitals.oldFmt = await page.evaluate(pageOldFormatImages); } catch {}
    // INP: 위험하지 않은 단추를 눌러 본다. 그동안 GET 이 아닌 요청과 다른 사이트로 가는 요청은 막는다(아무것도 보내지 않음).
    try {
      const origin = new URL(page.url()).origin;
      await page.setRequestInterception(true);
      page.on('request', rq => { try { if (rq.method() !== 'GET' || (new URL(rq.url()).origin !== origin && rq.resourceType() !== 'image' && rq.resourceType() !== 'font' && rq.resourceType() !== 'stylesheet')) rq.abort(); else rq.continue(); } catch { try { rq.continue(); } catch {} } });
      const labels = await page.evaluate(pageCollectTargets, RISKY.source, 5);
      const start = page.url(); const pressed = []; const ev = [];
      for (let k = 0; k < labels.length; k++) {
        const h = await page.$(`[data-qa-inp="${k}"]`); if (!h) continue;
        try { await h.tap(); pressed.push(labels[k]); } catch { continue; }
        await new Promise(r => setTimeout(r, 700));
        if (page.url().split('#')[0] !== start.split('#')[0]) break; // 다른 쪽으로 넘어가면 멈춤(그 탭의 값은 새 쪽에서 사라짐)
        // 탭마다 쌓인 값을 바로 가져온다(다음 탭에서 쪽이 넘어가도 앞의 값은 남게)
        try { ev.push(...await page.evaluate(() => window.__ev.splice(0))); } catch {}
        try { await page.keyboard.press('Escape'); } catch {}
        await new Promise(r => setTimeout(r, 200));
      }
      vitals.inp = inpFromEntries(ev.filter(e => e.name !== 'keydown' && e.name !== 'keyup' && e.name !== 'keypress'));
      vitals.pressed = pressed;
    } catch (e) { vitals.inp = null; }
  } catch (e) { err = String(e.message || e).slice(0, 100); }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ctx.close();
  return { headers, vitals, err };
}

async function runAxe(browser, url, vp, AXE) {
  const page = await browser.newPage();
  // 검사 도구(axe)를 <script> 로 끼워 넣으므로, 쪽 안 스크립트를 해시로만 허용하는 쪽(Strict CSP)에서는 막힌다.
  // 이 단계에서만 쪽의 CSP 를 건너뛴다. 성능·기능·콘솔 오류·심화(보안 정책) 점검은 실제 CSP 가 켜진 채로 돈다.
  await page.setBypassCSP(true);
  await page.setViewport(vp === 390 ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1366, height: 900 });
  try {
    await page.goto(mapUrl(url), { waitUntil: 'networkidle2', timeout: 45000 });
    await new Promise(r => setTimeout(r, 1500));
    await page.addScriptTag({ content: AXE });
    return await page.evaluate(async tags => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
      return r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
    }, AXE_TAGS);
  } catch (e) { return null; } finally { await page.close(); }
}

// 붙여넣기 시험: 따로 떼어 낸 브라우저 문맥(저장소를 나누지 않음)에서, GET 이 아닌 요청과 다른 쪽으로 가는 이동은 막고 돌린다.
// 쪽의 paste 처리가 무언가 저장하거나 보내도 다른 측정과 사이트에 남지 않게.
async function runPaste(browser, url) {
  let ctx = null;
  try {
    ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
    await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const permRecs = []; await page.exposeFunction('__qaPermRec', (x) => { if (permRecs.length < 200) permRecs.push(String(x)); });
    await page.evaluateOnNewDocument(permHook);
    await page.setRequestInterception(true);
    let loaded = false;
    page.on('request', rq => { if (rq.method() !== 'GET' || (loaded && rq.isNavigationRequest() && rq.frame() === page.mainFrame())) rq.abort().catch(() => {}); else rq.continue().catch(() => {}); });
    await page.goto(mapUrl(url), { waitUntil: 'load', timeout: 45000 }); loaded = true;
    await new Promise(r => setTimeout(r, 3000)); // 늦게 묻는 권한도 잡게 3초
    const perm = permFrom(permRecs);
    const paste = await page.evaluate(pagePasteBlocked).catch(() => null);
    return { paste, perm };
  } catch (e) { return null; } finally { if (ctx) await ctx.close().catch(() => {}); }
}

async function runBfcache(browser, url) {
  const page = await browser.newPage(); let issues = null, auditsOk = false;
  // 문제 목록은 뒤로 와서까지 모은 뒤에 고른다(늦게 난 것도 셈). Audits 를 못 켰으면 「못 잼」(null).
  const depNow = () => (auditsOk ? depTypes(issues) : null);
  try {
    const cdp = await page.createCDPSession(); await cdp.send('Page.enable');
    let ev = null; cdp.on('Page.backForwardCacheNotUsed', e => { ev = e; });
    issues = []; cdp.on('Audits.issueAdded', e => issues.push(e.issue)); auditsOk = await cdp.send('Audits.enable').then(() => true, () => false);
    await page.goto(mapUrl(url), { waitUntil: 'load', timeout: 45000 });
    await new Promise(r => setTimeout(r, 1500));
    await page.goto('chrome://terms', { waitUntil: 'load', timeout: 15000 });
    await page.goBack({ waitUntil: 'load', timeout: 30000 });
    await new Promise(r => setTimeout(r, 1500));
    return { bf: bfReasons(ev), dep: depNow() };
  } catch (e) { const dep = depNow(); return dep ? { bf: null, dep } : null; } finally { await page.close(); }
}

// Tab 으로 돌며 초점이 모두 가리는 곳(WCAG 2.2 2.4.11)·초점이 안 보이는 곳(2.4.7)을 찾는다. PC 폭에서, 최대 40번.
async function runFocus(browser, url) {
  const page = await browser.newPage();
  await page.setBypassCSP(true); // 재기용 <style>(부드러운 굴리기 끄기)을 넣으므로 이 단계만 CSP 건너뜀
  await page.setViewport({ width: 1366, height: 900 });
  try {
    await page.goto(mapUrl(url), { waitUntil: 'networkidle2', timeout: 45000 });
    // 부드럽게 굴리기(scroll-behavior: smooth)가 있으면 초점이 간 뒤 화면이 늦게 따라온다 → 재는 동안만 끈다
    await page.addStyleTag({ content: 'html,body,*{scroll-behavior:auto!important}' });
    await new Promise(r => setTimeout(r, 1500));
    const checks = [];
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press('Tab'); await new Promise(r => setTimeout(r, 250));
      const c = await page.evaluate(pageFocusCheck);
      if (c.none && k > 0) break; // 끝까지 돌아 몸통으로 돌아옴
      checks.push(c);
    }
    return focusRules(checks);
  } catch (e) { return null; } finally { await page.close(); }
}

// 320px 폭에서 쪽 전체가 가로로 넘치는지(1.4.10), 글자 간격을 넓혔을 때 새로 잘리는 글이 있는지(1.4.12)
async function runLayout(browser, url) {
  const page = await browser.newPage();
  await page.setBypassCSP(true); // 재기용 <style>(글자 간격)을 넣으므로 이 단계만 CSP 건너뜀
  try {
    // 데스크톱 배치(isMobile 아님)로 폭 320 CSS px: viewport meta 가 없는 쪽도 980px 같은 넓은 기본 폭으로 피해 가지 못하게
    await page.setViewport({ width: 320, height: 640, isMobile: false, deviceScaleFactor: 1 });
    await page.goto(mapUrl(url), { waitUntil: 'networkidle2', timeout: 45000 });
    await new Promise(r => setTimeout(r, 1500));
    const reflow = await page.evaluate(pageReflowCheck);
    if (reflow.width > 330) return null; // 320 으로 열리지 않았으면 판정하지 않음
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await new Promise(r => setTimeout(r, 800));
    const before = await page.evaluate(pageClipScan);
    await page.addStyleTag({ content: SPACING_CSS });
    await new Promise(r => setTimeout(r, 800));
    const after = await page.evaluate(pageClipScan);
    return { reflow, rules: layoutRules(reflow, newlyClipped(before, after)) };
  } catch (e) { return null; } finally { await page.close(); }
}

// 움직임 줄이기를 켠 채로 열어 6초 뒤에도 도는 위치·크기 움직임(2.2.2)
async function runMotion(browser, url) {
  const page = await browser.newPage();
  try {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.setViewport({ width: 1366, height: 900, deviceScaleFactor: 1 });
    await page.goto(mapUrl(url), { waitUntil: 'networkidle2', timeout: 45000 });
    await new Promise(r => setTimeout(r, 6000));
    const scan = await page.evaluate(pageMotionScan);
    let auth = await page.evaluate(pageAuthCheck); // 같은 쪽에서 비밀번호 칸 붙여넣기·자동 채움(3.3.8)
    // v3.6: 단추로 여는 로그인 창도 연다. 다른 쪽으로 넘어가는 이동과 GET 이 아닌 요청은 막는다(아무것도 보내지 않음).
    const openers = await page.evaluate(pageLoginOpeners);
    if (openers.length) {
      await page.setRequestInterception(true);
      page.on('request', rq => { if (rq.method() !== 'GET' || (rq.isNavigationRequest() && rq.frame() === page.mainFrame())) rq.abort().catch(() => {}); else rq.continue().catch(() => {}); });
      for (const { id, label } of openers) {
        await page.evaluate(i => { const b = document.querySelector('[data-qa-login="' + i + '"]'); if (b) b.click(); }, id);
        await new Promise(r => setTimeout(r, 800));
        for (const m of await page.evaluate(pageAuthCheck)) if (!auth.some(a => a.name === m.name)) auth.push({ ...m, name: m.name + '·' + label.slice(0, 10) });
      }
    }
    return { scan, auth, rules: [...motionRules(scan), ...authRules(auth)] };
  } catch (e) { return null; } finally { await page.close(); }
}

async function main() {
  const targets = readCsv(path.join(HERE, 'db', 'targets.csv')).filter(t => !ONLY.length || ONLY.includes(t.id));
  const req = createRequire(import.meta.url);
  const AXE = fs.readFileSync(req.resolve('axe-core/axe.min.js'), 'utf8');
  // 화면 점검: 가장 최근 run_*.json 에서 화면마다 가장 낮은 폭
  const runFiles = fs.readdirSync(OUT).filter(f => /^run_.*\.json$/.test(f)).sort();
  const ux = {};
  for (const f of runFiles) { // 오래된 것부터 읽어 최근 것이 덮게
    const j = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'));
    const by = {};
    for (const r of j.results) { if (!by[r.id] || r.score < by[r.id].score) by[r.id] = r; }
    Object.assign(ux, by);
  }
  const NAMES = { clipped_nav: '메뉴 잘림', hidden_menu: '숨은 메뉴', overflow: '가로 넘침', small_font: '작은 글씨', small_input: '작은 입력칸', small_tap: '작은 터치', covered: '가림', img_broken: '깨진 이미지', img_noalt: 'alt 없음', unnamed: '이름 없는 단추', dup_label: '같은 이름 다른 곳', dead_hash: '죽은 # 링크', dead_links: '깨진 링크', console_errors: '콘솔 오류', raw_error_text: '내부 값 노출', forms_without_consent: '동의 칸 없는 양식', long_mailto: '긴 mailto', load_error: '열리지 않음' };
  let deep = {}; try { for (const r of JSON.parse(fs.readFileSync(path.join(OUT, 'deep_latest.json'), 'utf8')).results) deep[r.id] = r; } catch {}

  const { default: puppeteer } = await import('puppeteer'); // 시험(npm test)은 puppeteer 없이 돌도록 여기서 불러옴
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const results = [];
  for (const t of targets) {
    // 성능은 다섯 번 재서 항목마다 가운데 값을 쓴다(한 번 잰 값은 흔들림이 큼)
    const tries = []; for (let k = 0; k < PERF_RUNS; k++) tries.push(await measurePage(browser, t.url));
    const okTries = tries.filter(x => !x.err);
    const m = okTries.length ? { headers: okTries[0].headers, vitals: medianVitals(okTries.map(x => x.vitals)), err: '' } : tries[0];
    if (!m.err && m.vitals) { const r = await runBfcache(browser, t.url); if (r && r.bf) m.vitals.bfBlock = r.bf; if (r && r.dep) m.vitals.dep = r.dep; else m.vitals.depUnmeasured = true; const iso = await runPaste(browser, t.url); if (iso && Array.isArray(iso.paste)) m.vitals.pasteBlocked = iso.paste; else m.vitals.pasteUnmeasured = true; if (iso && Array.isArray(iso.perm)) m.vitals.permOnLoad = iso.perm; else m.vitals.permUnmeasured = true; }
    const rules = {};
    let axeOk = true;
    for (const vp of [390, 1366]) { const r = await runAxe(browser, t.url, vp, AXE); if (!r) { axeOk = false; continue; } for (const v of r) rules[v.id] = rules[v.id] ? { ...v, nodes: Math.max(rules[v.id].nodes, v.nodes) } : v; }
    const fr = await runFocus(browser, t.url);
    if (fr) for (const v of fr.rules) rules[v.id] = v;
    const lr = await runLayout(browser, t.url);
    if (lr) for (const v of lr.rules) rules[v.id] = v;
    const mr = await runMotion(browser, t.url);
    if (mr) for (const v of mr.rules) rules[v.id] = v;
    const u = ux[t.id];
    const uxNames = u ? Object.entries(u.counts || {}).filter(([k, v]) => v && NAMES[k]).map(([k, v]) => `${NAMES[k]} ${v}`).join(', ') : '';
    const c = combine({ uxScore: u ? u.score : null, uxNames, axeRules: axeOk ? Object.values(rules) : null, vitals: m.err ? {} : m.vitals, headers: m.headers, deep: deep[t.id] });
    results.push({ id: t.id, app: t.app, ...c, vitals: m.vitals, err: m.err, focus: fr, layout: lr, motion: mr });
    process.stdout.write(`${t.id} 통합 ${c.total}점 (LCP ${m.vitals?.lcp ? Math.round(m.vitals.lcp) : '—'}ms CLS ${m.vitals?.cls?.toFixed?.(3) ?? '—'} TBT ${m.vitals?.tbt != null ? Math.round(m.vitals.tbt) : '—'}ms)\n`);
  }
  await browser.close();

  const now = new Date().toISOString();
  const order = ['a11y', 'ux', 'perf', 'security', 'network', 'storage', 'maintenance'];
  let md = `# 통합 100점 기준 ${RUBRIC} · ${now.slice(0, 16)}Z\n\n기준과 근거: \`claude-qa/SCORE-V3.md\`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재요. v3.2부터 단추를 실제로 눌러 INP 를 재고 Tab 으로 초점을 보며, v3.3부터 320px 리플로·글자 간격, v3.4부터 움직임 줄이기 설정에서도 멈추지 않는 움직임(2.2.2), v3.5부터 비밀번호 칸 붙여넣기·자동 채움(3.3.8)(v3.6부터 단추로 여는 로그인 창까지)도 봐서 앞 판보다 엄격해요.\n\n`;
  md += `| 화면 | 총점/100 | ${order.map(k => `${AREA_KO[k]}/${CAP[k]}`).join(' | ')} | LCP | CLS | TBT | INP |\n|---|---|${order.map(() => '---').join('|')}|---|---|---|---|\n`;
  for (const r of results) md += `| ${r.id} ${r.app} | **${r.total}**${r.unmeasured?.length ? '(환산)' : ''} | ${order.map(k => r.parts[k] ?? '못 잼').join(' | ')} | ${r.vitals?.lcp ? (r.vitals.lcp / 1000).toFixed(1) + '초' : '—'} | ${r.vitals?.cls != null ? r.vitals.cls.toFixed(2) : '—'} | ${r.vitals?.tbt != null ? Math.round(r.vitals.tbt) + 'ms' : '—'} | ${r.vitals?.inp != null ? Math.round(r.vitals.inp) + 'ms' : '—'} |\n`;
  md += '\n## 감점 이유(큰 것부터)\n';
  for (const r of results) {
    md += `\n### ${r.id} ${r.app} — ${r.total}점${r.err ? ` (성능 측정 오류: ${r.err})` : ''}\n`;
    for (const x of [...r.lost].sort((a, b) => b.p - a.p)) md += `- [${AREA_KO[x.area] || x.area}] ${x.msg} −${x.p}\n`;
    md += `- (참고) INP 를 재려고 누른 단추: ${(r.vitals?.pressed || []).join(' · ') || '없음(누를 만한 단추를 못 찾음 → TBT 로 대신)'}\n`;
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'score_latest.md'), md);
  fs.writeFileSync(path.join(OUT, `score_${now.slice(0, 16).replace(/[-:]/g, '')}.md`), md);
  const csv = path.join(HERE, 'db', 'score_runs.csv');
  if (!fs.existsSync(csv)) fs.writeFileSync(csv, 'run_at,rubric,id,total,' + order.join(',') + ',lcp_ms,cls,tbt_ms\n');
  fs.appendFileSync(csv, results.map(r => [now, RUBRIC, r.id, r.total, ...order.map(k => r.parts[k]), r.vitals?.lcp != null ? Math.round(r.vitals.lcp) : '', r.vitals?.cls != null ? r.vitals.cls.toFixed(3) : '', r.vitals?.tbt != null ? Math.round(r.vitals.tbt) : ''].join(',')).join('\n') + '\n');
  // 눌러 본 검사(v3.2)는 따로 쌓는다: INP·누른 단추 수·Tab 으로 닿은 곳·초점 가림·초점 안 보임
  const icsv = path.join(HERE, 'db', 'interact_runs.csv');
  if (!fs.existsSync(icsv)) fs.writeFileSync(icsv, 'run_at,rubric,id,inp_ms,pressed,focus_reached,focus_obscured,focus_invisible\n');
  fs.appendFileSync(icsv, results.map(r => [now, RUBRIC, r.id, r.vitals?.inp != null ? Math.round(r.vitals.inp) : '', (r.vitals?.pressed || []).length, r.focus ? r.focus.reached : '', r.focus ? (r.focus.rules.find(x => x.id === 'focus-not-obscured') || { nodes: 0 }).nodes : '', r.focus ? (r.focus.rules.find(x => x.id === 'focus-visible') || { nodes: 0 }).nodes : ''].join(',')).join('\n') + '\n');
  console.log('보고: ' + path.join(OUT, 'score_latest.md'));
}
