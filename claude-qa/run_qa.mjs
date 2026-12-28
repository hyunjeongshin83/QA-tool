// MedIT Claude QA — 공개 화면을 휴대폰·태블릿·PC 폭으로 열어 기계로 잴 수 있는 것을 잰다.
// 쓰는 법:  node claude-qa/run_qa.mjs [--only T01,T08] [--out claude-qa/reports]
// 필요: npm i puppeteer  (CI 에서는 워크플로가 설치)
// 이 스크립트는 읽기만 한다: 양식을 보내거나, 로그인하거나, 결제 단추를 누르지 않는다.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import { withResourceUrl } from './lib/console_text.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = (opt('--only', '') || '').split(',').filter(Boolean);
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
// --map "https://공개주소/=http://localhost:8800/" : 공개 주소에 닿지 않는 환경에서 저장소 사본을 대신 연다(여러 개는 ; 로)
const MAP = (opt('--map', '') || '').split(';').filter(Boolean).map(x => x.split('='));
const mapUrl = u => { for (const [a, b] of MAP) if (u.startsWith(a)) return b + u.slice(a.length); return u; };
const VIEW = { 390: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
               768: { width: 768, height: 1024, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
               1366: { width: 1366, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 } };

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

// 페이지 안에서 도는 측정. 숫자와 짧은 예시만 돌려준다(화면 글 전체를 옮기지 않음).
function measure(mobile) {
  const W = document.documentElement.clientWidth;
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (el.closest('details:not([open])') && !el.closest('summary')) return false; // 닫힌 '자세히 보기' 안은 안 보임(B31)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05; };
  const desc = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 80);
  const label = el => (el.getAttribute('aria-label') || el.innerText || el.value || el.title || (el.querySelector('img') && el.querySelector('img').alt) || '').trim().replace(/\s+/g, ' ');
  const out = { overflow: [], small_font: [], small_input: [], small_tap: [], covered: [], img_broken: [], img_noalt: [], unnamed: [], dup_label: [], dead_hash: [], raw_error_text: [], hash_routes: [], clipped_nav: [], hidden_menu: [], forms_without_consent: [], long_mailto: [], links: [] };

  // C01 넘침
  if (document.documentElement.scrollWidth > W + 1) {
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue; const r = el.getBoundingClientRect();
      if (r.right > W + 1 && getComputedStyle(el).position !== 'fixed') { out.overflow.push(desc(el)); if (out.overflow.length >= 5) break; }
    }
    if (!out.overflow.length) out.overflow.push('document');
  }
  // C01b 메뉴 잘림: 머리말·nav 안 링크가 보이는 상자 밖으로 잘림
  for (const nav of document.querySelectorAll('header, nav, .nav, .links, .topbar')) {
    if (!vis(nav)) continue; const nr = nav.getBoundingClientRect();
    for (const a of nav.querySelectorAll('a,button')) { if (!vis(a)) continue; const r = a.getBoundingClientRect();
      if (/skip/i.test(a.className) || r.right <= 0 || r.left >= innerWidth) continue; // 건너뛰기 링크·화면 밖
      let scroller = false; for (let p = a.parentElement; p && p !== nav.parentElement; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll') { scroller = true; break; } }
      if (scroller) continue; // 옆으로 밀어 보는 메뉴는 의도된 것
      const cut = r.right > nr.right + 1 || r.left < nr.left - 1 || a.scrollWidth > a.clientWidth + 1;
      let hidden = false; for (let p = a.parentElement; p && p !== nav.parentElement; p = p.parentElement) { const s2 = getComputedStyle(p); if (s2.overflowX === 'hidden' || s2.overflowX === 'clip') { const pr = p.getBoundingClientRect(); if (r.right > pr.right + 1 || r.left < pr.left - 1) { hidden = true; break; } } }
      const cov = document.elementFromPoint(Math.min(r.right - 3, innerWidth - 2), r.top + r.height / 2);
      const overlapped = cov && cov !== a && !a.contains(cov) && cov.closest('a,button') && cov.closest('a,button') !== a;
      if (cut || hidden || overlapped) out.clipped_nav.push(desc(a) + ' "' + label(a).slice(0, 16) + '"'); }
  }
  // C01c PC에서 옆으로 숨은 메뉴: 휠·터치 없이 넘겨 볼 표시가 없으면 사용자는 뒤쪽 메뉴를 못 찾음
  if (!mobile) for (const sc of document.querySelectorAll('header *, nav *')) {
    const cs = getComputedStyle(sc); if (!(cs.overflowX === 'auto' || cs.overflowX === 'scroll') || !vis(sc)) continue;
    if (sc.scrollWidth <= sc.clientWidth + 4 || !sc.querySelector('a,button')) continue;
    const cr = sc.getBoundingClientRect(); const hid = [...sc.querySelectorAll('a,button')].filter(a => a.getBoundingClientRect().left >= cr.right - 4).length;
    const ctl = [...(sc.parentElement ? sc.parentElement.querySelectorAll('button') : [])].some(b => !sc.contains(b) && vis(b) && /more|next|arrow|scroll|›|»|▶/i.test(b.className + b.textContent + (b.getAttribute('aria-label') || '')));
    if (hid && !ctl) out.hidden_menu.push(desc(sc) + ' 뒤쪽 ' + hid + '개 안 보임');
  }
  // C02 작은 글씨 (글자 노드가 있는 요소만)
  const minF = mobile ? 12 : 11;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue;
    const el = t.parentElement; if (!el || seen.has(el) || !vis(el)) continue; seen.add(el);
    if (el.closest('script,style,noscript,svg,code,pre')) continue;
    const fs_ = parseFloat(getComputedStyle(el).fontSize);
    if (fs_ < minF) out.small_font.push(desc(el) + ' ' + fs_ + 'px');
  }
  // C03 입력칸 16px
  if (mobile) for (const el of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')) {
    if (vis(el) && !el.readOnly && !el.disabled && parseFloat(getComputedStyle(el).fontSize) < 16) out.small_input.push(desc(el) + ' ' + getComputedStyle(el).fontSize);
  }
  // C04·C05 터치 크기(눌림 영역) · 가림
  const taps = [...document.querySelectorAll('a[href],button,[role=button],input[type=checkbox],input[type=radio],select,summary')].filter(vis);
  for (const el of taps) {
    const r = el.getBoundingClientRect();
    const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && el.parentElement.innerText.trim().length > label(el).length + 10;
    if (mobile && !inline && (r.width < 44 || r.height < 44)) {
      // 눌림 영역: 가운데에서 위아래·좌우로 몇 점을 찍어 이 요소가 잡히는 범위를 본다
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let hitH = 0, hitW = 0;
      for (let d = -30; d <= 30; d += 2) {
        // 체크박스·라디오를 감싼 label 을 눌러도 켜지므로 label 도 눌림 영역으로 셈(B35)
        const lab = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]'));
        const hit = t => t && (t === el || el.contains(t) || (lab && (t === lab || lab.contains(t))));
        const a = document.elementFromPoint(cx, cy + d); if (hit(a)) hitH += 2;
        const b = document.elementFromPoint(cx + d, cy); if (hit(b)) hitW += 2;
      }
      /* 화면 가장자리에 걸친 것은 재지 않음(B35) */ if (r.top >= 30 && r.bottom <= innerHeight - 30 && (hitH < 44 || hitW < 44)) out.small_tap.push(desc(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' "' + label(el).slice(0, 20) + '"');
    }
    let clipped = false; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowX !== 'visible' || ps.overflowY !== 'visible') { const pr = p.getBoundingClientRect(); /* 스크롤 상자 밖으로 밀려난 것은 '가림'이 아님(B36) */ if (r.left < pr.left - 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.bottom > pr.bottom + 1) { clipped = true; break; } } }
    if (!clipped && r.top >= 0 && r.bottom <= innerHeight) {
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top && top !== el && !el.contains(top) && !top.contains(el)) {
        const f = top.closest('*'); let fixed = false; for (let p = top; p; p = p.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(p).position)) { fixed = true; break; }
        const fr = f.getBoundingClientRect(); const big = fr.width * fr.height > 0.4 * innerWidth * innerHeight;
        if (fixed && !big) out.covered.push(desc(el) + ' "' + label(el).slice(0, 16) + '" ← ' + desc(f));
      }
    }
  }
  // C06 이미지
  for (const im of document.images) {
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) out.img_broken.push(im.getAttribute('src').slice(0, 80));
    if (!im.hasAttribute('alt') && vis(im)) out.img_noalt.push((im.getAttribute('src') || '').slice(0, 80));
  }
  // C07 이름 없음 · 같은 이름 다른 곳
  const byName = new Map();
  for (const el of taps) {
    const n = label(el); if (!n && el.tagName !== 'SELECT' && el.type !== 'checkbox' && el.type !== 'radio') out.unnamed.push(desc(el));
    if (n && n.length <= 20) { const dest = el.getAttribute('href') || el.getAttribute('onclick') || el.id || desc(el); if (!byName.has(n)) byName.set(n, new Set()); byName.get(n).add(dest); }
  }
  for (const [n, s] of byName) if (s.size > 1 && [...s].some(d => d && !d.startsWith('#'))) out.dup_label.push(n + ' → ' + s.size + '곳');
  // C08 죽은 단추·링크 목록
  for (const a of document.querySelectorAll('a[href]')) {
    const h = a.getAttribute('href');
    if (h === '#' && !a.onclick && !a.getAttribute('onclick') && !a.getAttribute('role')) out.dead_hash.push(desc(a) + ' "' + label(a).slice(0, 20) + '"');
    else if (h.startsWith('#') && h.length > 1 && !document.getElementById(decodeURIComponent(h.slice(1))) && !document.getElementsByName(h.slice(1)).length) out.hash_routes.push(h);
    else if (/^mailto:/i.test(h) && h.length > 2000) out.long_mailto.push(h.length + '자');
    else if (!/^(mailto|tel|javascript|data):/i.test(h)) out.links.push(a.href.split('#')[0]);
  }
  // C10 영문 예외·내부 값 노출
  const skipSel = 'code,pre,kbd,samp,textarea,.err,.example,.code,[data-example]';
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let body = '';
  while (tw.nextNode()) { const pe = tw.currentNode.parentElement; if (!pe || pe.closest(skipSel) || pe.closest('script,style,noscript') || !vis(pe)) continue; body += tw.currentNode.textContent + ' '; }
  for (const pat of [/\bundefined\b/, /\bNaN\b/, /\[object Object\]/, /\bnull\b(?![-\w])/, /TypeError|ReferenceError|SyntaxError/, /\bError:\s/]) {
    const m = body.match(pat); if (m) { const i = body.indexOf(m[0]); out.raw_error_text.push(body.slice(Math.max(0, i - 15), i + 25).replace(/\s+/g, ' ')); }
  }
  // C11 동의 칸
  for (const f of document.querySelectorAll('form')) {
    const asks = f.querySelector('input[type=email],input[name*=name i],input[name*=github i],input[id*=email i]');
    const txt = f.innerText;
    if (asks && !/동의|consent/i.test(txt)) out.forms_without_consent.push(desc(f));
  }
  out.links = [...new Set(out.links)];
  return out;
}

const targets = readCsv(path.join(HERE, 'db', 'targets.csv')).filter(t => !ONLY.length || ONLY.includes(t.id));
fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString().replace(/[:]/g, '').slice(0, 15) + 'Z';
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = []; const linkCache = new Map();

async function checkLink(page, url, origin) {
  if (!url.startsWith(origin) || linkCache.has(url)) return linkCache.get(url);
  let st = 0; try { const r = await page.evaluate(async u => { try { const x = await fetch(u, { method: 'GET', redirect: 'follow' }); return x.status; } catch (e) { return -1; } }, url); st = r; } catch { st = -1; }
  linkCache.set(url, st); return st;
}

for (const t of targets) {
  for (const vp of t.viewports.split('|').map(Number)) {
    const page = await browser.newPage();
    await page.setViewport(VIEW[vp] || { width: vp, height: 900 });
    if (VIEW[vp]?.isMobile) await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MedIT-ClaudeQA');
    const consoleErrors = [], failed = [];
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(withResourceUrl(m.text(), m.location()?.url)); });
    page.on('pageerror', e => consoleErrors.push(('pageerror: ' + e.message).slice(0, 140)));
    page.on('requestfailed', r => { const u = r.url(); if (!/\.(mp4|webm)(\?|$)/.test(u)) failed.push(u.slice(0, 100) + ' ' + (r.failure()?.errorText || '')); });
    page.on('response', r => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(mapUrl(t.url)).origin) failed.push(r.status() + ' ' + r.url().slice(0, 100)); });
    let m, loadErr = '';
    try {
      const resp = await page.goto(mapUrl(t.url), { waitUntil: 'networkidle2', timeout: 45000 });
      if (!resp || resp.status() >= 400) loadErr = 'HTTP ' + (resp ? resp.status() : '없음');
      await new Promise(r => setTimeout(r, 3500));
      m = await page.evaluate(measure, !!VIEW[vp]?.isMobile);
      const origin = new URL(mapUrl(t.url)).origin; const dead = [];
      for (const u of m.links.slice(0, 60)) { const s = await checkLink(page, u, origin); if (s !== undefined && (s >= 400 || s === -1)) dead.push(s + ' ' + u); }
      m.dead_links = dead; delete m.links;
      await page.screenshot({ path: path.join(OUT, `${t.id}_${vp}.png`), fullPage: false });
    } catch (e) { loadErr = String(e.message || e).slice(0, 120); m = {}; }
    const envRe = /ERR_TUNNEL_CONNECTION_FAILED|ERR_FAILED|ERR_PROXY|ERR_NAME_NOT_RESOLVED/;
    m.env_errors = MAP.length ? consoleErrors.filter(x => envRe.test(x)) : [];
    m.console_errors = consoleErrors.filter(x => !(MAP.length && envRe.test(x))); m.failed_requests = failed; if (loadErr) m.load_error = [loadErr];
    const keys = ['overflow', 'clipped_nav', 'hidden_menu', 'small_font', 'small_input', 'small_tap', 'covered', 'img_broken', 'img_noalt', 'unnamed', 'dup_label', 'dead_hash', 'dead_links', 'console_errors', 'raw_error_text', 'forms_without_consent', 'long_mailto', 'load_error', 'hash_routes', 'env_errors'];
    const counts = Object.fromEntries(keys.map(k => [k, (m[k] || []).length]));
    const weight = { hash_routes: 0, env_errors: 0, clipped_nav: 8, hidden_menu: 10, overflow: 10, small_font: 1, small_input: 3, small_tap: 2, covered: 5, img_broken: 5, img_noalt: 1, unnamed: 3, dup_label: 3, dead_hash: 3, dead_links: 5, console_errors: 4, raw_error_text: 8, forms_without_consent: 10, long_mailto: 2, load_error: 100 };
    const penalty = keys.reduce((s, k) => s + Math.min(counts[k], 5) * weight[k], 0);
    results.push({ id: t.id, app: t.app, url: t.url, viewport: vp, score: Math.max(0, 100 - penalty), counts, detail: Object.fromEntries(keys.map(k => [k, (m[k] || []).slice(0, 6)])) });
    await page.close();
    process.stdout.write(`${t.id} ${vp}px  ${Math.max(0, 100 - penalty)}점\n`);
    // 보고서는 일부 회차에서만 저장소에 올라가므로, 콘솔 오류는 실행 기록에도 바로 남긴다
    for (const e of (m.console_errors || []).slice(0, 3)) process.stdout.write(`  콘솔 오류: ${e}\n`);
  }
}
await browser.close();

// 결과: JSON 전체 · 사람이 읽는 요약 · qa_runs.csv 한 줄씩
fs.writeFileSync(path.join(OUT, `run_${stamp}.json`), JSON.stringify({ run_at: stamp, results }, null, 1));
const csvKeys = ['overflow', 'small_font', 'small_input', 'small_tap', 'covered', 'img_broken', 'img_noalt', 'unnamed', 'dead_links', 'console_errors', 'raw_error_text'];
const csvFile = path.join(HERE, 'db', 'qa_runs.csv');
for (const r of results) fs.appendFileSync(csvFile, [stamp, r.id, r.viewport, ...csvKeys.map(k => r.counts[k] ?? 0), r.score].join(',') + '\n');
const NAMES = { hash_routes: '# 링크(눌러 확인)', env_errors: '점검 환경 네트워크 막힘(점수 제외)', clipped_nav: '메뉴 잘림·겹침', hidden_menu: 'PC에서 옆으로 숨은 메뉴', overflow: '가로 넘침', small_font: '작은 글씨', small_input: '입력칸 16px 미만', small_tap: '44px 미만 터치', covered: '고정 요소에 가림', img_broken: '안 뜨는 이미지', img_noalt: 'alt 없음', unnamed: '이름 없는 단추', dup_label: '같은 이름 다른 곳', dead_hash: '죽은 # 링크', dead_links: '깨진 링크', console_errors: '콘솔 오류', raw_error_text: '영문 예외·내부 값 노출', forms_without_consent: '동의 칸 없는 양식', long_mailto: '긴 mailto', load_error: '열리지 않음' };
let md = `# Claude QA 실행 ${stamp}\n\n| 화면 | 폭 | 점수 | 찾은 것 |\n|---|---|---|---|\n`;
for (const r of results) md += `| ${r.id} ${r.app} | ${r.viewport} | ${r.score} | ${Object.entries(r.counts).filter(([, v]) => v).map(([k, v]) => `${NAMES[k]} ${v}`).join(' · ') || '없음'} |\n`;
md += `\n## 세부(화면마다 최대 6개)\n`;
for (const r of results) { const d = Object.entries(r.detail).filter(([, v]) => v.length); if (!d.length) continue; md += `\n### ${r.id} ${r.app} · ${r.viewport}px\n`; for (const [k, v] of d) md += `- **${NAMES[k]}**: ${v.map(x => '`' + String(x).replace(/`/g, "'") + '`').join(', ')}\n`; }
fs.writeFileSync(path.join(OUT, `run_${stamp}.md`), md);
fs.writeFileSync(path.join(OUT, 'latest.md'), md);
console.log('\n보고: ' + path.join(OUT, `run_${stamp}.md`));
