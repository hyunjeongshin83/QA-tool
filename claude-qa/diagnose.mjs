// 감점 원인 찾기 — 점수만으로는 무엇을 고칠지 모를 때, 공개 화면 하나를 열어 원인을 짚는다.
// 쓰는 법: node claude-qa/diagnose.mjs --only T12 [--pages checkout.html,join.html] [--out claude-qa/reports]
// 읽기만 한다: 누르거나 채우거나 보내지 않는다. 측정 조건은 score_v3.mjs 와 같다(390px · CPU 4배 느리게 · 느린 4G).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ID = opt('--only', '');
const PAGES = (opt('--pages', '') || '').split(',').filter(Boolean);
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
const line = fs.readFileSync(path.join(HERE, 'db', 'targets.csv'), 'utf8').split('\n').find(l => l.startsWith(ID + ','));
if (!ID || !line) { console.error('--only 에 targets.csv 의 번호 하나를 적어 주세요'); process.exit(1); }
const URL0 = line.split(',')[2];
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const out = [];
const say = (...x) => { const s = x.join(' '); out.push(s); console.log(s); };
const short = (s, n = 160) => String(s ?? '').replace(/\s+/g, ' ').slice(0, n);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

// 1) 성능: LCP 요소, 화면 밀림 원인, 긴 작업, 받은 파일
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MedIT-ClaudeQA');
  const cdp = await page.createCDPSession();
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const req = {};
  cdp.on('Network.requestWillBeSent', e => { req[e.requestId] = { url: e.request.url, t0: e.timestamp, type: e.type, pri: e.request.initialPriority }; });
  cdp.on('Network.loadingFinished', e => { if (req[e.requestId]) { req[e.requestId].t1 = e.timestamp; req[e.requestId].kb = e.encodedDataLength / 1024; } });
  await page.evaluateOnNewDocument(() => {
    const d = window.__d = { lcp: [], shifts: [], tasks: [], fcp: null };
    const sel = el => { if (!el || el.nodeType !== 1) el = el && el.parentElement; if (!el) return '(사라진 요소)'; const p = []; for (let i = 0; el && el !== document.body && i < 4; i++, el = el.parentElement) p.unshift(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join(' > '); };
    window.__sel = sel;
    const r4 = r => [r.x, r.y, r.width, r.height].map(Math.round).join(',');
    const ob = (type, f) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true }); } catch {} };
    ob('largest-contentful-paint', e => d.lcp.push({ t: Math.round(e.startTime), load: Math.round(e.loadTime), size: e.size, url: e.url, el: sel(e.element), txt: (e.element?.textContent || '').trim().slice(0, 50) }));
    ob('layout-shift', e => { if (!e.hadRecentInput) d.shifts.push({ t: Math.round(e.startTime), v: e.value, src: (e.sources || []).map(s => sel(s.node) + ' [' + r4(s.previousRect) + ' → ' + r4(s.currentRect) + ']') }); });
    ob('paint', e => { if (e.name === 'first-contentful-paint') d.fcp = Math.round(e.startTime); });
    ob('longtask', e => d.tasks.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }));
    ob('long-animation-frame', e => (e.scripts || []).forEach(s => { if (s.duration > 40) (d.loaf ||= []).push({ t: Math.round(s.startTime), d: Math.round(s.duration), src: s.sourceURL, fn: s.sourceFunctionName, by: s.invoker, pos: s.sourceCharPosition }); }));
  });
  const resp = await page.goto(URL0, { waitUntil: 'load', timeout: 60000 });
  await new Promise(r => setTimeout(r, 5000));
  const html = await resp.text();
  const d = await page.evaluate(() => window.__d);
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { ttfb: Math.round(n.responseStart), htmlEnd: Math.round(n.responseEnd), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  say(`# 감점 원인 · ${ID} · ${URL0} · ${new Date().toISOString().slice(0, 16)}Z\n`);
  say('## 시간(ms)', JSON.stringify({ ...nav, fcp: d.fcp }));
  say('\n## LCP 후보(마지막이 최종)'); d.lcp.forEach(x => say('-', JSON.stringify(x)));
  say('\n## 화면 밀림(큰 것부터) 합계', d.shifts.reduce((s, x) => s + x.v, 0).toFixed(3)); [...d.shifts].sort((a, b) => b.v - a.v).slice(0, 10).forEach(x => say(`- ${x.v.toFixed(4)} @${x.t}ms\n    ${x.src.join('\n    ')}`));
  say('\n## 긴 작업'); d.tasks.forEach(x => say(`- ${x.t}ms 에 ${x.d}ms`)); (d.loaf || []).sort((a, b) => b.d - a.d).slice(0, 12).forEach(x => say('  스크립트', JSON.stringify(x)));
  const rs = Object.values(req).filter(r => r.kb != null); const t0 = Math.min(...Object.values(req).map(r => r.t0));
  say(`\n## 받은 파일 ${rs.length}개 · ${Math.round(rs.reduce((s, r) => s + r.kb, 0))}KB (큰 것부터 25)`);
  rs.sort((a, b) => b.kb - a.kb).slice(0, 25).forEach(r => say(`- ${Math.round(r.kb)}KB ${r.type} ${r.pri} ${Math.round((r.t0 - t0) * 1000)}→${Math.round((r.t1 - t0) * 1000)}ms ${short(r.url, 150)}`));
  // HTML 속 덩어리
  const blocks = (re, label) => { const xs = [...html.matchAll(re)].map(m => ({ n: Buffer.byteLength(m[0]), at: html.slice(0, m.index).split('\n').length, s: short(m[0].replace(/^<[^>]*>/, ''), 90) })).sort((a, b) => b.n - a.n); say(`- ${label}: ${xs.length}개, 합 ${Math.round(xs.reduce((s, x) => s + x.n, 0) / 1024)}KB`); xs.slice(0, 5).forEach(x => say(`    ${Math.round(x.n / 1024)}KB ${x.at}번째 줄: ${x.s}`)); };
  say(`\n## HTML ${Math.round(Buffer.byteLength(html) / 1024)}KB 속 덩어리`);
  blocks(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/gi, '안에 쓴 스크립트'); blocks(/<style[^>]*>[\s\S]*?<\/style>/gi, '안에 쓴 스타일'); blocks(/data:[a-z]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi, 'base64 그림·글꼴'); blocks(/<!--[\s\S]*?-->/g, '설명글(주석)'); blocks(/<svg[\s\S]*?<\/svg>/gi, 'svg');
  say('\n## head 의 태그'); const head = html.slice(0, html.search(/<\/head>/i)); [...head.matchAll(/<(link|meta|script)\b[^>]*>/gi)].forEach(m => { if (/stylesheet|preload|preconnect|src=|http-equiv|referrer|viewport/i.test(m[0])) say('-', short(m[0], 230)); });
  say('\n## 밖에서 부르는 스크립트(전체)'); [...html.matchAll(/<script\b[^>]*\bsrc=[^>]*>/gi)].forEach(m => say('-', short(m[0], 230)));
  say('\n## 안에 쓴 on… 속성 수', (html.match(/\son[a-z]+\s*=\s*["']/gi) || []).length);
  say('\n## 첫 화면 그림'); (await page.evaluate(() => [...document.images].filter(i => i.getBoundingClientRect().top < 900).slice(0, 14).map(i => { const r = i.getBoundingClientRect(); return [window.__sel(i), (i.currentSrc || i.src).slice(-90), `원본 ${i.naturalWidth}x${i.naturalHeight}`, `보임 ${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.top)}`, 'width속성 ' + i.getAttribute('width'), 'loading ' + i.getAttribute('loading'), 'priority ' + i.getAttribute('fetchpriority')].join(' | '); }))).forEach(x => say('-', x));
  await page.close();
}

// 2) 접근성: 어긴 요소까지 · 작은 글씨 종류별 수
for (const w of [390, 1366]) {
  const page = await browser.newPage();
  await page.setViewport(w === 390 ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1366, height: 900 });
  await page.goto(URL0, { waitUntil: 'networkidle2', timeout: 45000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 1500));
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async tags => (await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] })).violations.map(x => ({ id: x.id, impact: x.impact, nodes: x.nodes.slice(0, 5).map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 260), why: (n.failureSummary || '').replace(/\s+/g, ' ').slice(0, 260) })) })), TAGS);
  say(`\n## 접근성(axe) ${w}px`); v.forEach(x => { say(`- ${x.id} (${x.impact})`); x.nodes.forEach(n => say(`    ${n.t}\n      ${short(n.h, 260)}\n      ${n.why}`)); });
  const small = await page.evaluate(min => { const c = {}; document.querySelectorAll('body *').forEach(el => { if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return; const cs = getComputedStyle(el), f = parseFloat(cs.fontSize); if (f < min && cs.visibility !== 'hidden' && el.getClientRects().length) { const k = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' < ' + (el.parentElement?.className || el.parentElement?.tagName) + ' ' + f + 'px'; c[k] = (c[k] || 0) + 1; } }); return c; }, w === 390 ? 12 : 11);
  say('- 작은 글씨', JSON.stringify(small));
  await page.close();
}
await browser.close();

// 3) 다른 쪽이 부르는 스크립트(읽기만)
for (const p of ['', ...PAGES]) {
  const u = new URL(p, URL0).href; const r = await fetch(u).catch(() => null); if (!r) { say(`\n## ${u} 못 읽음`); continue; }
  const t = await r.text(); say(`\n## ${u} ${r.status}`);
  [...t.matchAll(/https?:\/\/[a-z0-9.-]*(daumcdn|kakaocdn|daum\.net)[^"'\s)]*/gi)].forEach(m => say('- 우편번호·카카오 주소:', t.slice(0, m.index).split('\n').length + '번째 줄', m[0]));
  if (!p) for (const h of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'permissions-policy', 'cross-origin-opener-policy', 'strict-transport-security', 'server', 'cache-control']) say(`- 헤더 ${h}: ${r.headers.get(h) || '없음'}`);
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `diagnose_${ID}.md`), out.join('\n') + '\n');
