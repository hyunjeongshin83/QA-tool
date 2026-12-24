// MedIT Claude QA — 화면 평가(이미징 평가). 공개 화면을 찍어 사람이 보기에 편한지 숫자로 잰다.
// 쓰는 법:  node claude-qa/visual_eval.mjs [--only T01,T07] [--out claude-qa/reports] [--map "공개주소=사본주소"]
// 무료: 외부 유료 API를 부르지 않는다. 읽기만 한다(양식 보내기·로그인·결제 단추 누르기 없음).
//
// 근거(VISUAL-EVAL.md 에 정리):
//  - Reinecke 외 CHI 2013: 첫인상 호감은 '시각 복잡도'가 높을 때 가장 크게 떨어지고, 낮음·중간은 비슷. 색감(colorfulness)은 영향이 작다.
//    복잡도 지표로 공간 분할(quadtree) 잎 개수, 글 묶음 수, 그림 영역 수를 씀 → 여기서는 quadtree 잎·글 묶음·그림 수·윤곽 밀도.
//  - Hasler & Süsstrunk 2003 colorfulness 공식.
//  - NN/g 시선추적: 보는 시간의 57%가 첫 화면 → 첫 화면에 주 행동 단추가 가리지 않고 보이는지.
//  - UICrit(UIST 2024): LLM 화면 비평은 배치·색 대비·글 읽기·단추 쓰기·배우기 쉬움 5갈래 → prompts/llm_visual_review.md

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = (opt('--only', '') || '').split(',').filter(Boolean);
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
const MAP = (opt('--map', '') || '').split(';').filter(Boolean).map(x => x.split('='));
const mapUrl = u => { for (const [a, b] of MAP) if (u.startsWith(a)) return b + u.slice(a.length); return u; };
const VIEW = { 390: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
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

// 페이지 안: 첫 화면 구조(DOM)를 잰다. 숫자와 짧은 예시만 돌려준다.
function domMeasure() {
  const vw = innerWidth, vh = innerHeight;
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); if (e.closest('details:not([open])') && !e.closest('summary')) return false; return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw && s.visibility !== 'hidden' && +s.opacity > 0.05; };
  const desc = e => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')).slice(0, 60);
  const label = e => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const fixedOf = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return x; return null; };
  // 첫 화면의 누를 것 중 떠 있는(fixed) 다른 요소에 가린 것
  const covered = [];
  const acts = [...document.querySelectorAll('a[href],button,[role=button],input,select,textarea')].filter(vis).filter(e => !fixedOf(e));
  for (const e of acts) {
    const r = e.getBoundingClientRect();
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width * 0.85, r.top + r.height / 2], [r.left + r.width * 0.15, r.top + r.height / 2]];
    let hit = 0, by = null;
    for (const [x, y] of pts) { if (x < 0 || y < 0 || x >= vw || y >= vh) continue; const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && fixedOf(t)) { hit++; by = fixedOf(t); } }
    if (hit) covered.push(`${label(e) || desc(e)} ← ${desc(by)}`);
  }
  // 주 행동 단추(크고 눈에 띄는 단추)가 첫 화면에 있는지
  const ctas = acts.filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); const bg = s.backgroundColor; return r.height >= 36 && r.width >= 80 && r.bottom <= vh && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg); });
  // 글 묶음 수(첫 화면): 글이 직접 든 블록 요소
  const blocks = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (!vis(e) || /^(SCRIPT|STYLE|SVG|PATH)$/i.test(e.tagName)) continue;
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) { let b = e; while (b && getComputedStyle(b).display.startsWith('inline')) b = b.parentElement; if (b) blocks.add(b); }
  }
  const imgs = [...document.querySelectorAll('img,svg,canvas,video,picture')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.width * r.height > 1600; });
  // 쪽 전체: 길이(화면 몇 장), 긴 문단
  const longP = [...document.querySelectorAll('p,li')].filter(e => e.offsetParent && (e.innerText || '').trim().length > 220).length;
  const words = (document.body.innerText || '').replace(/\s+/g, ' ').length;
  const fold_count = document.querySelectorAll('details').length;
  // C26 접기 방식(최신 표준): 제목을 summary 안에 넣었는지, 하나만 열리는 접기(name)를 썼는지, ::details-content·움직임 줄이기 규칙이 있는지
  let css = ''; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) css += r.cssText + '\n'; } catch (e) {} }
  const fold_q = { heading_in_summary: [...document.querySelectorAll('summary')].filter(x => x.querySelector('h1,h2,h3,h4,h5,h6,[role=heading]')).length,
    exclusive: document.querySelectorAll('details[name]').length, details_content: /::details-content/.test(css), dc_motion: css.split('}').some(r => /::details-content/.test(r) && /(transition|animation)\s*:\s*(?!none)/.test(r)), reduced_motion: /prefers-reduced-motion/.test(css) };
  return { fold_count, fold_q, screens: +(document.documentElement.scrollHeight / vh).toFixed(1), covered, cta_above_fold: ctas.length, text_groups: blocks.size, image_areas: imgs.length, long_paragraphs: longP, chars: words };
}

// 스크린샷 픽셀 지표(브라우저 canvas 로 계산 — 이미지 라이브러리 설치 없음)
async function pixelMeasure(browser, png) {
  const p = await browser.newPage();
  await p.setContent('<canvas id=c></canvas>');
  const r = await p.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const W = img.width, H = img.height, c = document.getElementById('c'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data;
    // Hasler–Süsstrunk colorfulness
    let n = 0, sRG = 0, sYB = 0, qRG = 0, qYB = 0; const hist = new Map();
    const lum = new Float32Array(W * H);
    for (let i = 0, k = 0; i < d.length; i += 4, k++) {
      const R = d[i], G = d[i + 1], B = d[i + 2]; const rg = R - G, yb = 0.5 * (R + G) - B;
      sRG += rg; sYB += yb; qRG += rg * rg; qYB += yb * yb; n++;
      lum[k] = 0.299 * R + 0.587 * G + 0.114 * B;
      const key = (R >> 4) << 8 | (G >> 4) << 4 | (B >> 4); hist.set(key, (hist.get(key) || 0) + 1);
    }
    const mRG = sRG / n, mYB = sYB / n; const sdRG = Math.sqrt(Math.max(0, qRG / n - mRG * mRG)), sdYB = Math.sqrt(Math.max(0, qYB / n - mYB * mYB));
    const colorfulness = Math.sqrt(sdRG ** 2 + sdYB ** 2) + 0.3 * Math.sqrt(mRG ** 2 + mYB ** 2);
    // 여백: 가장 흔한 색(배경)과 그 이웃 색의 비율
    const top = [...hist.entries()].sort((a, b) => b[1] - a[1]);
    const bg = top[0][0]; let near = 0;
    for (const [k, v] of hist) { const dr = Math.abs((k >> 8) - (bg >> 8)), dg = Math.abs(((k >> 4) & 15) - ((bg >> 4) & 15)), db = Math.abs((k & 15) - (bg & 15)); if (dr + dg + db <= 2) near += v; }
    const colors = top.filter(([, v]) => v / n > 0.002).length;
    // 윤곽 밀도(간단한 기울기 임계)
    let edges = 0;
    for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) { const k = y * W + x; const gx = lum[k + 1] - lum[k - 1], gy = lum[k + W] - lum[k - W]; if (gx * gx + gy * gy > 900) edges++; }
    const edge_density = edges / (((H - 2) / 2) * ((W - 2) / 2));
    // quadtree 잎: 밝기 분산(>600)이 크면 4등분(최소 16px)
    let leaves = 0;
    const varOf = (x0, y0, w, h) => { let s = 0, q = 0, m = 0; const st = Math.max(1, Math.floor(Math.min(w, h) / 16)); for (let y = y0; y < y0 + h; y += st) for (let x = x0; x < x0 + w; x += st) { const v = lum[y * W + x]; s += v; q += v * v; m++; } const mu = s / m; return q / m - mu * mu; };
    const split = (x, y, w, h) => { if (w < 16 || h < 16 || varOf(x, y, w, h) < 600) { leaves++; return; } const hw = w >> 1, hh = h >> 1; split(x, y, hw, hh); split(x + hw, y, w - hw, hh); split(x, y + hh, hw, h - hh); split(x + hw, y + hh, w - hw, h - hh); };
    split(0, 0, W, H);
    return { colorfulness: +colorfulness.toFixed(1), whitespace: +(near / n).toFixed(2), colors, edge_density: +edge_density.toFixed(3), quadtree_leaves: leaves, leaves_per_10k_px: +(leaves / (W * H) * 1e4).toFixed(2) };
  }, Buffer.from(png).toString('base64')); // puppeteer 24 는 Uint8Array 를 돌려줌
  await p.close();
  return r;
}

// 점수: 100에서 빼는 방식. 기준값은 VISUAL-EVAL.md 와 같다. 대표님이 QA-tool 기준을 바꾸면 여기와 그 문서를 함께 고친다.
function score(m, vp) {
  const notes = []; let s = 100;
  const mob = vp < 600;
  const scrMax = mob ? 15 : 8;
  if (m.screens > scrMax) { const p = Math.min(20, Math.round((m.screens - scrMax) / scrMax * 10)); s -= p; notes.push(`쪽이 화면 ${m.screens}장 길이예요(권장 ${scrMax}장 이하) −${p}`); }
  if (m.covered.length) { const p = Math.min(20, 8 * m.covered.length); s -= p; notes.push(`첫 화면 누를 것 ${m.covered.length}개가 떠 있는 단추에 가려요 −${p}`); }
  if (!m.cta_above_fold) { s -= 10; notes.push('첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10'); }
  const lp = m.leaves_per_10k_px; const lpMax = mob ? 24 : 12; // 임시 기준(2026-12-24, 대표님 사이트 11개 분포의 위쪽). 4주 쌓이면 visual_runs.csv 분포로 다시 맞춤
  if (lp > lpMax) { const p = Math.min(10, Math.round((lp - lpMax) / lpMax * 20)); s -= p; notes.push(`첫 화면이 복잡해요(공간 분할 ${lp}/1만px, 권장 ${lpMax} 이하) −${p}`); }
  const tgMax = mob ? 18 : 30;
  if (m.text_groups > tgMax) { const p = Math.min(10, m.text_groups - tgMax); s -= p; notes.push(`첫 화면 글 묶음 ${m.text_groups}개(권장 ${tgMax}개 이하) −${p}`); }
  if (m.whitespace < 0.35) { s -= 5; notes.push(`여백이 적어요(배경 비율 ${m.whitespace}) −5`); }
  if (m.colorfulness > 80) { s -= 5; notes.push(`색이 너무 많아요(colorfulness ${m.colorfulness}) −5`); }
  if (m.long_paragraphs > 12) { const p = Math.min(10, Math.round(m.long_paragraphs / 6)); s -= p; notes.push(`220자 넘는 긴 문단 ${m.long_paragraphs}개 −${p}`); }
  if (m.screens > scrMax && m.fold_count === 0) notes.push('긴 쪽인데 접힌 곳(자세히 보기)이 없어요 → C22 접기 기준');
  if (m.fold_q && m.fold_count) { // C26 · P08·P09 · db/web_features_watch.csv
    if (m.fold_q.heading_in_summary) { const p = Math.min(6, 2 * m.fold_q.heading_in_summary); s -= p; notes.push(`접기 머리(summary) 안에 제목 ${m.fold_q.heading_in_summary}개: 화면 읽기에서 제목으로 못 찾아요 → 제목은 밖에 두기(C26) −${p}`); }
    if (m.fold_q.exclusive) notes.push(`하나만 열리는 접기(name) ${m.fold_q.exclusive}개: 화면 확대 사용자에게 내용이 밀려나요. 꼭 필요한지 LLM 확인(C26)`);
    if (!m.fold_q.details_content) notes.push('접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26)');
    if (m.fold_q.dc_motion && !m.fold_q.reduced_motion) /* 실제로 움직일 때만(리뷰 #54) */ { s -= 2; notes.push('접기 애니메이션에 움직임 줄이기(prefers-reduced-motion) 설정이 없어요(C26) −2'); }
  }
  if (m.axe) { const bad = (m.axe.critical || 0) + (m.axe.serious || 0); if (bad) { const p = Math.min(15, 3 * bad); s -= p; notes.push(`접근성 검사(axe-core) 심각 ${bad}건 −${p}`); } }
  return { score: Math.max(0, s), notes };
}

// 무료 접근성 검사기 axe-core(MPL-2.0)가 설치돼 있으면 함께 돌림: npm i axe-core
let AXE = '';
try { const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url); AXE = fs.readFileSync(req.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { AXE = ''; }

const targets = readCsv(path.join(HERE, 'db', 'targets.csv')).filter(t => !ONLY.length || ONLY.includes(t.id));
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [];
for (const t of targets) {
  for (const vp of [390, 1366]) {
    const page = await browser.newPage();
    await page.setViewport(VIEW[vp]);
    let row = { id: t.id, app: t.app, vp };
    try {
      await page.goto(mapUrl(t.url), { waitUntil: 'networkidle2', timeout: 45000 });
      await new Promise(r => setTimeout(r, 1500));
      // 쪽 끝까지 천천히 내렸다 올려서 나타나기 효과를 깨운 뒤 첫 화면을 본다
      await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < Math.min(h, 60000); y += innerHeight * 0.8) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
      await new Promise(r => setTimeout(r, 1200));
      const dm = await page.evaluate(domMeasure);
      if (AXE) { try { await page.addScriptTag({ content: AXE }); dm.axe = await page.evaluate(async () => { const r = await window.axe.run(document, { resultTypes: ['violations'] }); const c = { critical: 0, serious: 0, moderate: 0, minor: 0, rules: [] }; for (const v of r.violations) { c[v.impact] = (c[v.impact] || 0) + v.nodes.length; c.rules.push(v.id + '×' + v.nodes.length); } return c; }); } catch (e) { dm.axe = null; } }
      const png = await page.screenshot({ type: 'png' });
      fs.writeFileSync(path.join(OUT, `visual_${t.id}_${vp}.png`), png);
      const pm = await pixelMeasure(browser, png);
      Object.assign(row, dm, pm);
      Object.assign(row, score(row, vp));
    } catch (e) { row.error = String(e.message || e).slice(0, 120); row.score = ''; row.notes = []; }
    await page.close();
    results.push(row);
    console.log(t.id, vp + 'px', row.score === '' ? '오류' : row.score + '점');
  }
}
await browser.close();

const now = new Date().toISOString();
const md = [`# 화면 평가(이미징 평가) — ${now.slice(0, 16).replace('T', ' ')} UTC`, '',
  '첫 화면을 찍어 복잡도·여백·색·가림을 재고, 쪽 길이와 긴 문단을 셉니다. 근거와 기준은 `claude-qa/VISUAL-EVAL.md`. 이 점수는 기계 기준이고, 최종 판단은 `claude-qa/prompts/llm_visual_review.md`로 LLM이 화면을 보고 합니다.', '',
  '| 화면 | 폭 | 점수 | 화면 장수 | 접힌 곳 | 가림 | 주 단추 | 공간 분할/1만px | 글 묶음 | 여백 | 색감 | axe 심각 |', '|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...results.map(r => `| ${r.id} ${r.app} | ${r.vp} | ${r.score === '' ? '오류' : r.score} | ${r.screens ?? ''} | ${r.fold_count ?? ''} | ${r.covered ? r.covered.length : ''} | ${r.cta_above_fold ?? ''} | ${r.leaves_per_10k_px ?? ''} | ${r.text_groups ?? ''} | ${r.whitespace ?? ''} | ${r.colorfulness ?? ''} | ${r.axe ? (r.axe.critical || 0) + (r.axe.serious || 0) : '—'} |`),
  '', '## 고칠 점', '',
  ...results.filter(r => (r.notes || []).length || r.error).map(r => `- **${r.id} ${r.vp}px**: ${r.error ? '열지 못함 ' + r.error : r.notes.join(' / ')}${r.covered && r.covered.length ? ' (가린 것: ' + r.covered.slice(0, 3).join(', ') + ')' : ''}${r.axe && r.axe.rules.length ? ' · axe: ' + r.axe.rules.slice(0, 5).join(', ') : ''}`), ''].join('\n');
fs.writeFileSync(path.join(OUT, 'visual_latest.md'), md);
const csv = path.join(HERE, 'db', 'visual_runs.csv');
const head = 'run_at,id,vp,score,screens,fold_count,covered,cta_above_fold,leaves_per_10k_px,text_groups,image_areas,whitespace,colorfulness,edge_density,long_paragraphs,axe_serious\n';
if (!fs.existsSync(csv)) fs.writeFileSync(csv, head);
fs.appendFileSync(csv, results.map(r => [now, r.id, r.vp, r.score, r.screens, r.fold_count, r.covered ? r.covered.length : '', r.cta_above_fold, r.leaves_per_10k_px, r.text_groups, r.image_areas, r.whitespace, r.colorfulness, r.edge_density, r.long_paragraphs, r.axe ? (r.axe.critical || 0) + (r.axe.serious || 0) : ''].map(x => x ?? '').join(',')).join('\n') + '\n');
console.log('보고:', path.join(OUT, 'visual_latest.md'));
