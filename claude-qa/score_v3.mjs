// MedIT Claude QA — 통합 100점 기준 v3
// 화면 쓰임새·접근성·성능·보안·네트워크·저장소·유지보수를 한 장 100점으로 합친다.
// 기준과 근거: claude-qa/SCORE-V3.md   (v1 = 화면 100점, v2 = 화면 100 + 심화 100 = 200점)
// 쓰는 법: run_qa.mjs, deep_scan.mjs 다음에  node claude-qa/score_v3.mjs [--only T01] [--map "공개주소=사본주소"]
// 읽기만 한다: 양식을 보내거나 로그인하거나 단추를 눌러 무언가를 바꾸지 않는다.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const RUBRIC = 'v3.1'; // v3.1: 한글 글꼴(Noto CJK)을 깐 점검 컴퓨터에서, 성능은 세 번 재서 가운데 값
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
  const lost = rules.map(r => ({ area: 'a11y', p: IMPACT[r.impact] || 1, msg: `${r.id}(${r.impact || '?'}) ${r.nodes}곳` }));
  return { score: Math.max(0, CAP.a11y - lost.reduce((s, x) => s + x.p, 0)), lost };
}

// 성능: Core Web Vitals 의 '좋음' 기준(web.dev) — LCP ≤2.5초, CLS ≤0.1, INP ≤200ms.
// INP 는 실험실에서 못 재니 web.dev 가 말한 대리 지표 TBT 를 쓰고, 같은 200ms 를 기준으로 쓴다(우리 선택).
// 기준의 1.6배 안이면 절반(우리 선택). 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 잰다.
export function perfScore({ lcp, cls, tbt }) {
  const lost = [];
  const part = (name, v, good, max, unit) => {
    if (v == null || Number.isNaN(v)) { lost.push({ area: 'perf', p: max, msg: `${name}을 못 잼` }); return 0; }
    if (v <= good) return max;
    const half = v <= good * 1.6; const got = half ? Math.floor(max / 2) : 0;
    lost.push({ area: 'perf', p: max - got, msg: `${name} ${unit(v)} (좋음 ${unit(good)} 이하)` });
    return got;
  };
  const s = part('LCP', lcp, 2500, 8, v => (v / 1000).toFixed(1) + '초') + part('CLS', cls, 0.1, 6, v => v.toFixed(2)) + part('TBT', tbt, 200, 6, v => Math.round(v) + 'ms');
  return { score: s, lost };
}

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

export const PERF_RUNS = 3;
export const median = xs => { const a = xs.filter(x => x != null && !Number.isNaN(x)).sort((p, q) => p - q); return a.length ? a[Math.floor((a.length - 1) / 2)] : null; };
export const medianVitals = vs => ({ lcp: median(vs.map(v => v && v.lcp)), cls: median(vs.map(v => v && v.cls)), tbt: median(vs.map(v => v && v.tbt)) });

const scale = (v, from, to) => Math.round((v / from) * to * 10) / 10;

export function combine({ uxScore, uxNames, axeRules, vitals, headers, deep }) {
  const parts = {}; const lost = [];
  // 화면 쓰임새: 화면 점검(가장 낮은 폭) 100점을 15점으로
  parts.ux = uxScore == null ? 0 : scale(uxScore, 100, CAP.ux);
  if (uxScore == null) lost.push({ area: 'ux', p: CAP.ux, msg: '화면 점검 결과 없음' });
  else if (uxScore < 100) lost.push({ area: 'ux', p: Math.round((CAP.ux - parts.ux) * 10) / 10, msg: `화면 점검 ${uxScore}점: ${uxNames || ''}`.trim() });
  const a = a11yScore(axeRules || []); parts.a11y = axeRules ? a.score : 0; lost.push(...(axeRules ? a.lost : [{ area: 'a11y', p: CAP.a11y, msg: '접근성 검사를 못 돌림' }]));
  const p = perfScore(vitals || {}); parts.perf = p.score; lost.push(...p.lost);
  const hs = headerScore(headers || {});
  const d = deep || { parts: { security: 0, network: 0, storage: 0, maintenance: 0 }, lost: [{ area: 'security', p: 40, msg: '심화 점검 결과 없음' }] };
  parts.security = Math.round((scale(d.parts.security, 40, 14) + hs.score) * 10) / 10;
  parts.network = scale(d.parts.network, 30, CAP.network);
  parts.storage = scale(d.parts.storage, 15, CAP.storage);
  parts.maintenance = scale(d.parts.maintenance, 15, CAP.maintenance);
  const ratio = { security: 14 / 40, network: 10 / 30, storage: 5 / 15, maintenance: 5 / 15 };
  for (const x of d.lost || []) lost.push({ area: x.area, p: Math.round(x.p * (ratio[x.area] || 1) * 10) / 10, msg: x.msg });
  lost.push(...hs.lost);
  const total = Math.round(Object.values(parts).reduce((s, v) => s + v, 0));
  return { total, parts, lost };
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
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__v.lcp = e.renderTime || e.loadTime || e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__v.fcp = e.startTime; }).observe({ type: 'paint', buffered: true }); } catch {}
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (window.__v.fcp != null && e.startTime >= window.__v.fcp) window.__v.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true }); } catch {}
  });
  let headers = {}; let vitals = {}; let err = '';
  try {
    const resp = await page.goto(mapUrl(url), { waitUntil: 'load', timeout: 60000 });
    headers = resp ? resp.headers() : {};
    await new Promise(r => setTimeout(r, 5000));
    vitals = await page.evaluate(() => window.__v);
  } catch (e) { err = String(e.message || e).slice(0, 100); }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ctx.close();
  return { headers, vitals, err };
}

async function runAxe(browser, url, vp, AXE) {
  const page = await browser.newPage();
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
    // 성능은 세 번 재서 항목마다 가운데 값을 쓴다(한 번 잰 값은 흔들림이 큼)
    const tries = []; for (let k = 0; k < PERF_RUNS; k++) tries.push(await measurePage(browser, t.url));
    const okTries = tries.filter(x => !x.err);
    const m = okTries.length ? { headers: okTries[0].headers, vitals: medianVitals(okTries.map(x => x.vitals)), err: '' } : tries[0];
    const rules = {};
    let axeOk = true;
    for (const vp of [390, 1366]) { const r = await runAxe(browser, t.url, vp, AXE); if (!r) { axeOk = false; continue; } for (const v of r) rules[v.id] = rules[v.id] ? { ...v, nodes: Math.max(rules[v.id].nodes, v.nodes) } : v; }
    const u = ux[t.id];
    const uxNames = u ? Object.entries(u.counts || {}).filter(([k, v]) => v && NAMES[k]).map(([k, v]) => `${NAMES[k]} ${v}`).join(', ') : '';
    const c = combine({ uxScore: u ? u.score : null, uxNames, axeRules: axeOk ? Object.values(rules) : null, vitals: m.err ? {} : m.vitals, headers: m.headers, deep: deep[t.id] });
    results.push({ id: t.id, app: t.app, ...c, vitals: m.vitals, err: m.err });
    process.stdout.write(`${t.id} 통합 ${c.total}점 (LCP ${m.vitals?.lcp ? Math.round(m.vitals.lcp) : '—'}ms CLS ${m.vitals?.cls?.toFixed?.(3) ?? '—'} TBT ${m.vitals?.tbt != null ? Math.round(m.vitals.tbt) : '—'}ms)\n`);
  }
  await browser.close();

  const now = new Date().toISOString();
  const order = ['a11y', 'ux', 'perf', 'security', 'network', 'storage', 'maintenance'];
  let md = `# 통합 100점 기준 ${RUBRIC} · ${now.slice(0, 16)}Z\n\n기준과 근거: \`claude-qa/SCORE-V3.md\`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재서 v3 점수와 바로 견줄 수 없어요.\n\n`;
  md += `| 화면 | 총점/100 | ${order.map(k => `${AREA_KO[k]}/${CAP[k]}`).join(' | ')} | LCP | CLS | TBT |\n|---|---|${order.map(() => '---').join('|')}|---|---|---|\n`;
  for (const r of results) md += `| ${r.id} ${r.app} | **${r.total}** | ${order.map(k => r.parts[k]).join(' | ')} | ${r.vitals?.lcp ? (r.vitals.lcp / 1000).toFixed(1) + '초' : '—'} | ${r.vitals?.cls != null ? r.vitals.cls.toFixed(2) : '—'} | ${r.vitals?.tbt != null ? Math.round(r.vitals.tbt) + 'ms' : '—'} |\n`;
  md += '\n## 감점 이유(큰 것부터)\n';
  for (const r of results) {
    md += `\n### ${r.id} ${r.app} — ${r.total}점${r.err ? ` (성능 측정 오류: ${r.err})` : ''}\n`;
    for (const x of [...r.lost].sort((a, b) => b.p - a.p)) md += `- [${AREA_KO[x.area] || x.area}] ${x.msg} −${x.p}\n`;
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'score_latest.md'), md);
  fs.writeFileSync(path.join(OUT, `score_${now.slice(0, 16).replace(/[-:]/g, '')}.md`), md);
  const csv = path.join(HERE, 'db', 'score_runs.csv');
  if (!fs.existsSync(csv)) fs.writeFileSync(csv, 'run_at,rubric,id,total,' + order.join(',') + ',lcp_ms,cls,tbt_ms\n');
  fs.appendFileSync(csv, results.map(r => [now, RUBRIC, r.id, r.total, ...order.map(k => r.parts[k]), r.vitals?.lcp != null ? Math.round(r.vitals.lcp) : '', r.vitals?.cls != null ? r.vitals.cls.toFixed(3) : '', r.vitals?.tbt != null ? Math.round(r.vitals.tbt) : ''].join(',')).join('\n') + '\n');
  console.log('보고: ' + path.join(OUT, 'score_latest.md'));
}
