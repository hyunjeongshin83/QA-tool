// MedIT Claude QA — 페이지 트리 수집 · 사이트 목적 자동인식 · 목적별 UX/인체공학 점검
// 쓰는 법:  node claude-qa/crawl.mjs [--sites S01,S05] [--max 10] [--map "https://공개/=http://localhost:8800/"]
// 필요: npm i puppeteer
// 읽기만 한다: 양식 보내기·로그인·회원가입·장바구니 담기·결제 주소는 열지 않는다.
// 근거는 db/research_log.csv 의 R01~R07, 목적별 기준은 db/purpose_rules.csv.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = (opt('--sites', '') || '').split(',').filter(Boolean);
const MAX = Number(opt('--max', 0)) || 0;
const OUT = path.resolve(opt('--out', path.join(HERE, 'reports')));
const MAP = (opt('--map', '') || '').split(';').filter(Boolean).map(x => x.split('='));
const toLocal = u => { for (const [a, b] of MAP) if (u.startsWith(a)) return b + u.slice(a.length); return u; };
const toPublic = u => { for (const [a, b] of MAP) if (u.startsWith(b)) return a + u.slice(b.length); return u; };
const VIEW = { 390: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
               1366: { width: 1366, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 } };
// 열지 않는 주소: 상태를 바꾸거나 계정이 필요한 곳
const SKIP = /(logout|signout|sign-out|delete|remove|add[_-]?to[_-]?cart|cart\/add|basket\/add|checkout|payment|\/pay\b|order|admin|login|signin|sign-in|signup|sign-up|join|register|mypage|account|wp-admin|dev\.html)/i;
const SKIP_EXT = /\.(pdf|zip|png|jpe?g|gif|webp|svg|mp4|webm|mp3|csv|xlsx?|docx?|pptx?|json|xml|txt|md|py|sh|js|mjs|css|ya?ml)(\?|#|$)/i;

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
  return { head, rows: body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))) };
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

// 주소 정리: #/경로(앱 안 화면)는 남기고 나머지 # 는 버림. 쿼리는 경로당 3개까지만.
function normalize(href, scope) {
  let u; try { u = new URL(href); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const route = /^#[!/]/.test(u.hash) ? u.hash : '';
  u.hash = route;
  const s = u.toString();
  if (!s.startsWith(scope) || SKIP.test(u.pathname + u.search + route) || SKIP_EXT.test(u.pathname)) return null;
  return s.replace(/index\.html(?=$|[?#])/, '');
}

// ── 페이지 안에서 도는 측정 ──────────────────────────────────────────
function inspect(mobile) {
  const VH = innerHeight, VW = innerWidth;
  const H = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05; };
  const absTop = el => el.getBoundingClientRect().top + scrollY;
  const screenOf = el => Math.floor(absTop(el) / VH) + 1;          // 몇 번째 화면에 처음 나오나
  const txt = el => (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g, ' ');
  const text = (document.body ? document.body.innerText : '') || '';
  const desc = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '')).slice(0, 60);

  // 목적 신호
  const priceRe = /(₩\s?\d[\d,]{2,}|\d{1,3}(,\d{3})+\s?원|\d{4,}\s?원)/g;
  const mainText = [...document.body.children].filter(c => !/^(HEADER|NAV|FOOTER|SCRIPT|STYLE)$/.test(c.tagName)).map(c => c.innerText || '').join(' ');
  const prices = (mainText.match(priceRe) || []).length + [...document.querySelectorAll('[itemprop=price],.price,[class*=price]')].filter(e => vis(e) && !e.closest('header,nav,footer')).length;
  const actions = [...document.querySelectorAll('a[href],button,[role=button],input[type=submit]')].filter(vis);
  const buyRe = /(구매|구입|바로\s?사기|장바구니|주문|담기|buy|add to cart|purchase|checkout)/i;
  const inChrome = el => !!el.closest('header,nav,footer,[role=navigation],[role=banner],[role=contentinfo]');
  const buy = actions.filter(a => buyRe.test(txt(a)) && !inChrome(a));
  const inputs = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea')].filter(vis);
  const choice = inputs.filter(i => i.type === 'radio' || i.type === 'checkbox').length;
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim().length;
  const paras = [...document.querySelectorAll('p, li, dd, blockquote')].filter(p => vis(p) && ownText(p) > 40 && !p.querySelector('p,li'));
  const headings = [...document.querySelectorAll('h1,h2,h3')].filter(vis);
  const sig = {
    prices, buy: buy.length, inputs: inputs.length, choice, forms: document.forms.length,
    password: !!document.querySelector('input[type=password]'), textChars: text.replace(/\s/g, '').length,
    paragraphs: paras.length, headings: headings.length, codes: document.querySelectorAll('pre,code').length,
    tables: document.querySelectorAll('table').length, figures: document.querySelectorAll('figure,img').length,
    pdf: document.querySelectorAll('a[href$=".pdf" i]').length, cites: (text.match(/doi\.org|et al\.|참고문헌|References/gi) || []).length,
    contact: document.querySelectorAll('a[href^="mailto:"],a[href^="tel:"]').length, textarea: document.querySelectorAll('textarea').length,
    canvas: document.querySelectorAll('canvas,[role=tablist],[role=tab]').length, buttons: actions.filter(a => a.tagName === 'BUTTON').length,
    sections: document.querySelectorAll('section').length, ols: document.querySelectorAll('ol').length,
  };

  // 첫 화면·스크롤 (R01)
  // 화면 낭독기용으로만 숨긴 h1(sr-only)은 제목이 있는 것으로 본다
  const srH1 = [...document.querySelectorAll('h1')].some(e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    const shown = e.checkVisibility ? e.checkVisibility({ visibilityProperty: true }) : !!e.getClientRects().length; // 조상이 display:none 이면 낭독기도 못 읽음
    const srStyle = (cs.clip && cs.clip !== 'auto') || (cs.clipPath && cs.clipPath !== 'none') || (cs.position === 'absolute' && cs.overflow === 'hidden');
    return shown && srStyle && r.width <= 2 && r.height <= 2 && (e.textContent || '').trim(); });
  const h1 = [...document.querySelectorAll('h1')].filter(vis).sort((a, b) => absTop(a) - absTop(b))[0] || null; // 보이는 h1 중 가장 위
  const primaryRe = /(시작|신청|문의|구매|장바구니|다운로드|등록|참여|질문|만들기|열기|바로|start|apply|contact|get|try|sign|download|join)/i;
  const prim = actions.filter(a => primaryRe.test(txt(a)) && txt(a).length <= 24);
  const ux = {
    screens: +(H / VH).toFixed(1),
    h1_fold: h1 ? screenOf(h1) : 0, h1_sr: srH1,
    cta_fold: prim.length ? Math.min(...prim.map(screenOf)) : 0,
    price_fold: 0, buy_fold: buy.length ? Math.min(...buy.map(screenOf)) : 0,
    contact_fold: (() => { const c = [...document.querySelectorAll('a[href^="mailto:" i],a[href^="tel:" i]')].filter(vis); return c.length ? Math.min(...c.map(screenOf)) : 0; })(),
    shipping_note: /(배송비|무료\s?배송|배송\s?안내|shipping)/i.test(text),
  };
  if (prices) { // 금액·통화가 여러 태그로 나뉜 것(<b>29,000</b>원)도 잡도록 짧은 묶음 단위로 찾음
    const one = new RegExp(priceRe.source);
    const cands = [...document.querySelectorAll('[itemprop=price],.price,[class*=price]')].filter(e => vis(e) && !inChrome(e));
    for (const e of document.querySelectorAll('body *')) { if (cands.length > 200) break; if (!vis(e) || inChrome(e)) continue; const t = (e.innerText || '').trim(); if (t.length <= 40 && one.test(t)) cands.push(e); }
    ux.price_fold = cands.length ? Math.min(...cands.map(screenOf)) : 0; }

  // 엄지 영역 (R02): 휴대폰에서 주 행동 단추가 화면 위 25%에만 있으면 손이 멂. 위 구석의 작은 닫기 단추.
  const er = { far_primary: [], corner_close: [], tap24: [], long_lines: [], tight_lines: [], low_contrast: [], motion_no_reduce: [], autoplay_video: [], form_fields: 0, numeric_no_inputmode: [] };
  if (mobile) {
    const firstScreen = [...new Set([...buy, ...prim])].filter(a => !inChrome(a)).filter(a => { const r = a.getBoundingClientRect(); return r.top + scrollY < VH; });
    if (firstScreen.length && firstScreen.every(a => a.getBoundingClientRect().bottom < VH * 0.25) && !buy.concat(prim).some(a => ['fixed', 'sticky'].includes(getComputedStyle(a).position) || a.closest('[style*=fixed],footer'))) er.far_primary.push(firstScreen.slice(0, 3).map(a => '"' + txt(a).slice(0, 14) + '"').join(' '));
    for (const b of actions) { const r = b.getBoundingClientRect(); if (r.top < VH * 0.15 && (r.left < 60 || r.right > VW - 60) && /^(×|✕|x|닫기|close)$/i.test(txt(b)) && (r.width < 44 || r.height < 44)) er.corner_close.push(desc(b) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  }
  // WCAG 2.5.8 24px (R03) — 문장 안 링크 제외
  for (const a of actions) { const r = a.getBoundingClientRect(); const inline = a.tagName === 'A' && getComputedStyle(a).display === 'inline';
    if (!inline && (r.width < 24 || r.height < 24) && r.top + scrollY < H) er.tap24.push(desc(a) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  // 읽기 쉬움 (R05): 한 줄 글자 수(한글 40·영문 80), 줄 간격 1.4 미만, 대비 4.5:1 미만
  const rgba = c => { const m = (c || '').match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]] : null; };
  const lumOf = ([r, g, b]) => { const f = v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  // 반투명 글자는 배경과 섞어서 대비를 잰다(rgba(0,0,0,.1) 글자는 흰 바탕에서 거의 안 보임)
  const contrast = (fg, bg) => { const F = rgba(fg), B = rgba(bg); if (!F || !B) return null; const a = F[3];
    const mix = [0, 1, 2].map(i => F[i] * a + B[i] * (1 - a)); const L1 = lumOf(mix), L2 = lumOf(B); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
  // 배경색을 조상에서 못 찾았을 때: 글 뒤에 그림·영상·배경 그림이 깔려 있으면 실제 배경을 알 수 없으므로 대비를 재지 않음
  const behindMedia = el => { const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 20);
    if (y < 0 || y > innerHeight) { el.scrollIntoView({ block: 'center' }); }
    const r2 = el.getBoundingClientRect(); const stack = document.elementsFromPoint(r2.left + r2.width / 2, r2.top + Math.min(r2.height / 2, 20));
    const i = stack.indexOf(el); const res = stack.slice(i + 1).some(b => /^(IMG|VIDEO|CANVAS|PICTURE|svg)$/i.test(b.tagName) || getComputedStyle(b).backgroundImage !== 'none');
    scrollTo(0, 0); return res; };
  // 배경: 반투명 판은 아래 배경과 차례로 섞는다. 배경 그림이 있으면 재지 않음(null)
  const bgOf = el => { const layers = []; let base = [255, 255, 255], found = false;
    for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none') return null;
      const m = s.backgroundColor.match(/[\d.]+/g); if (!m) continue; const a = m[3] === undefined ? 1 : +m[3]; if (a === 0) continue;
      found = true; if (a >= 1) { base = [+m[0], +m[1], +m[2]]; break; } layers.push([+m[0], +m[1], +m[2], a]); }
    for (const [r, g, b, a] of layers.reverse()) base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a)];
    return { color: `rgb(${base.map(Math.round).join(',')})`, guessed: !found }; };
  for (const p of paras.slice(0, 40)) {
    const s = getComputedStyle(p); const fs_ = parseFloat(s.fontSize); const w = p.getBoundingClientRect().width;
    const t = p.innerText || ''; const cjk = (t.match(/[\u3131-\uD79D\u4E00-\u9FFF]/g) || []).length / Math.max(1, t.replace(/\s/g, '').length) > 0.3;
    const perLine = cjk ? w / fs_ : w / (fs_ * 0.5);
    if (perLine > (cjk ? 44 : 88)) er.long_lines.push(desc(p) + ' 약 ' + Math.round(perLine) + '자');
    const lh = s.lineHeight === 'normal' ? 1.2 : parseFloat(s.lineHeight) / fs_;
    if (lh < 1.4) er.tight_lines.push(desc(p) + ' ' + lh.toFixed(2));
    const bgr = bgOf(p); const bg = bgr && bgr.color; if (bg) { const op = [...(function* () { for (let q = p; q; q = q.parentElement) yield parseFloat(getComputedStyle(q).opacity); })()].reduce((x, y) => x * y, 1);
      const F = rgba(s.color); if (F && op >= 0.2) { F[3] *= op; const cr = contrast(`rgba(${F.join(',')})`, bg); if (cr != null && cr < 4.5 && !(bgr.guessed && behindMedia(p))) er.low_contrast.push(desc(p) + ' ' + cr.toFixed(1) + ':1'); } }
  }
  // 몸이 편한 화면: 움직임 줄이기 설정을 따르는지 · 자동 재생 영상
  // 계속 도는 움직임 수 — 바깥에서 「움직임 줄이기」를 켠 뒤 다시 세어 실제로 멈추는지 본다
  const animCount = countLoops();
  for (const v of document.querySelectorAll('video[autoplay]')) if (vis(v)) er.autoplay_video.push((v.muted ? '소리 끔' : '소리 켬') + (v.controls ? '' : ' · 멈춤 단추 없음'));
  // 양식 칸 수 (R04) · 숫자칸 키보드
  for (const f of document.forms) { // 고르는 칸(라디오·체크)은 이름이 같으면 한 질문으로 셈
    const keys = new Set(); for (const e of f.elements) { if (!vis(e) || !/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) || /hidden|submit|button/.test(e.type)) continue;
      keys.add(/radio|checkbox/.test(e.type) && e.name ? 'g:' + e.name : e); }
    er.form_fields = Math.max(er.form_fields, keys.size); }
  if (mobile) for (const i of inputs) { const k = (i.name + ' ' + i.id + ' ' + (i.placeholder || '')).toLowerCase(); if (/(phone|tel|전화|휴대|우편|zip|수량|qty|나이|age|번호)/.test(k) && i.type === 'text' && !i.inputMode) er.numeric_no_inputmode.push(desc(i)); }

  // 다음 페이지 후보
  const links = [...document.querySelectorAll('a[href]')].map(a => a.href);
  return { animCount, title: (document.title || '').slice(0, 80), h1: h1 ? txt(h1).slice(0, 60) : '', sig, ux, er, links };
}

// 계속 도는(무한 반복) 움직임 수. inspect 안과 바깥 양쪽에서 씀
function countLoops() {
  return (document.getAnimations ? document.getAnimations() : []).filter(a => a.playState === 'running' && a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity).length;
}

// ── 목적 자동인식: 신호 점수가 가장 높은 목적 ─────────────────────────
function classify(s, url, isRoot) {
  const sc = {
    shop_product: (/subscribe|구독/i.test(url) ? 2 : 0) + (s.prices >= 1 && s.prices <= 6 ? (s.buy ? 3 : 1) : 0) + (s.buy ? 4 : 0) + (/product|goods|item|상품/i.test(url) ? 2 : 0),
    shop_list: (s.prices > 6 ? 5 : 0) + (s.buy > 3 ? 1 : 0),
    form: (s.inputs >= 3 ? 3 : 0) + (s.forms ? 2 : 0) + (s.choice >= 4 ? 2 : 0) + (/survey|form|apply|신청|설문|setup/i.test(url) ? 2 : 0),
    tool_app: (/cart|wish|member|message|tracking|basket|장바구니/i.test(url) ? 5 : 0) + (s.buttons >= 8 ? 2 : 0) + (s.canvas ? 3 : 0) + (s.inputs >= 2 && s.paragraphs < 4 ? 2 : 0) + (/app|builder|tool/i.test(url) ? 2 : 0),
    guide_doc: (/faq|qna|notice|help|guide|공지|안내/i.test(url) ? 3 : 0) + (s.paragraphs >= 8 ? 3 : 0) + (s.headings >= 5 ? 2 : 0) + (s.codes >= 2 ? 2 : 0) + (s.ols ? 1 : 0) + (/guide|doc|c0\d|lesson|intro|setup/i.test(url) ? 1 : 0),
    landing: (isRoot ? 3 : 0) + (s.sections >= 3 ? 2 : 0) + (s.headings >= 3 && s.paragraphs < 12 ? 2 : 0) + (/\/$/.test(url) ? 2 : 0),
    research: (s.tables ? 2 : 0) + (s.pdf ? 2 : 0) + (s.cites ? 3 : 0) + (/research|paper|report|hub/i.test(url) ? 2 : 0),
    contact: (s.contact ? 2 : 0) + (s.textarea ? 2 : 0) + (/contact|문의|issues/i.test(url) ? 2 : 0),
  };
  const ranked = Object.entries(sc).sort((a, b) => b[1] - a[1]);
  const [top, second] = ranked; const total = ranked.reduce((x, [, v]) => x + v, 0) || 1;
  return { purpose: top[1] ? top[0] : 'landing', confidence: +(top[1] / total).toFixed(2), runner_up: second[1] ? second[0] : '' };
}

// 목적별 기준으로 고칠 것 뽑기 (purpose_rules.csv 와 맞춤)
function findings(purpose, m, mobile) {
  const f = []; const u = m.ux, e = m.er;
  const add = (k, msg, w) => f.push({ k, msg, w });
  if (['landing', 'shop_list', 'shop_product', 'tool_app', 'form'].includes(purpose) && u.h1_fold !== 1 && !(u.h1_sr && !u.h1_fold)) add('h1_fold', u.h1_fold ? `큰 제목이 ${u.h1_fold}번째 화면에 처음 나옴` : '큰 제목(h1) 없음', 6);
  if (purpose === 'landing' && u.cta_fold !== 1) add('cta_fold', u.cta_fold ? `주 행동 단추가 ${u.cta_fold}번째 화면` : '주 행동 단추를 못 찾음', 6);
  if (purpose === 'shop_product') {
    if (!u.price_fold || u.price_fold > 2) add('price_fold', u.price_fold ? `가격이 ${u.price_fold}번째 화면` : '가격을 못 찾음', 8);
    if (!u.buy_fold || u.buy_fold > 2) add('buy_fold', u.buy_fold ? `구매 단추가 ${u.buy_fold}번째 화면` : '구매 단추를 못 찾음', 8);
    if (!u.shipping_note) add('shipping_note', '배송비 안내를 못 찾음(이탈 이유 1위: 예상 못 한 비용)', 6);
  }
  if (purpose === 'shop_list' && (!u.price_fold || u.price_fold > 1)) add('price_fold', u.price_fold ? `첫 가격이 ${u.price_fold}번째 화면` : '가격을 못 찾음', 5);
  if (purpose === 'form' && e.form_fields > 12) add('form_fields', `양식 칸 ${e.form_fields}개(12개 안팎 권장)`, 5);
  if (purpose === 'contact') { const f1 = Math.min(...[u.contact_fold, u.cta_fold].filter(x => x > 0), Infinity); // 메일·전화 링크나 문의 단추 중 먼저 나오는 것
    if (f1 === Infinity) add('contact_fold', '연락 방법(메일·전화 링크나 문의 단추)을 못 찾음', 4); else if (f1 > 1) add('contact_fold', `연락 방법이 ${f1}번째 화면`, 4); }
  if (u.screens > 12 && ['landing', 'shop_product'].includes(purpose)) add('long_page', `${u.screens}화면 길이(첫 세 화면이 보는 시간의 81%)`, 3);
  const each = (k, arr, w, label) => { if (arr.length) add(k, `${label} ${arr.length}곳 예: ${arr.slice(0, 3).join(' / ')}`, Math.min(arr.length, 5) * w); };
  if (mobile) { each('far_primary', e.far_primary, 4, '주 행동 단추가 화면 위쪽에만(엄지 멂)'); each('corner_close', e.corner_close, 3, '위 구석 작은 닫기'); each('numeric_no_inputmode', e.numeric_no_inputmode, 1, '숫자칸인데 숫자 키보드 아님'); }
  each('tap24', e.tap24, 2, '24px 미만 누르는 곳(WCAG 2.5.8)');
  if (['guide_doc', 'research', 'landing', 'shop_product'].includes(purpose)) { each('long_lines', e.long_lines, 1, '한 줄이 긴 글'); each('tight_lines', e.tight_lines, 1, '줄 간격 1.4 미만'); }
  each('low_contrast', e.low_contrast, 2, '글자 대비 4.5:1 미만');
  each('motion_no_reduce', e.motion_no_reduce, 3, '움직임 줄이기 미지원');
  each('autoplay_video', e.autoplay_video, 3, '자동 재생 영상');
  return f;
}

// ── 실행 ──────────────────────────────────────────────────────────
const sites = readCsv(path.join(HERE, 'db', 'sites.csv')).rows.filter(s => !ONLY.length || ONLY.includes(s.id));
fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString().replace(/[:]/g, '').slice(0, 15) + 'Z';
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const all = [];

for (const site of sites) {
  const cap = MAX || Number(site.max_pages) || 20;
  const vps = site.viewports.split('|').map(Number);
  const queue = site.start_url.split('|').filter(Boolean).map(u => ({ url: normalize(u, site.scope) || u, parent: '', depth: 0 }));
  const seen = new Set(queue.map(q => q.url)); const perPath = new Map(); const pages = [];
  while (queue.length && pages.length < cap) {
    const node = queue.shift(); const rec = { site: site.id, url: node.url, parent: node.parent, depth: node.depth, views: {} };
    for (const vp of vps) {
      const page = await browser.newPage(); await page.setViewport(VIEW[vp]);
      if (VIEW[vp].isMobile) await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 MedIT-ClaudeQA');
      try {
        const resp = await page.goto(toLocal(node.url), { waitUntil: 'networkidle2', timeout: 40000 });
        if (!resp || resp.status() >= 400) throw new Error('HTTP ' + (resp ? resp.status() : '응답 없음'));
        await new Promise(r => setTimeout(r, 2500));
        // 스크롤해야 나타나는 글(서서히 나타나기)·늦게 뜨는 그림을 먼저 띄우고 맨 위로 돌아옴
        await page.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H && y < 60000; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 600)); });
        await page.evaluate(`window.countLoops = ${countLoops.toString()}`);
        const m = await page.evaluate(inspect, VIEW[vp].isMobile);
        m.status = resp ? resp.status() : 0;
        if (m.animCount) { // 움직임 줄이기 설정을 켜고 다시 셈 (규칙이 있는지가 아니라 실제로 멈추는지)
          await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
          await new Promise(r => setTimeout(r, 700));
          const left = await page.evaluate(() => window.countLoops());
          if (left) m.er.motion_no_reduce.push(`계속 도는 움직임 ${left}/${m.animCount}개가 움직임 줄이기 설정에서도 안 멈춤`);
        }
        rec.views[vp] = m;
        for (const l of m.links) { // 성공한 폭 모두에서 링크를 모음(한 폭이 실패해도 트리가 끊기지 않게)
          const n = normalize(toPublic(l), site.scope); if (!n || seen.has(n)) continue;
          const key = n.split('?')[0]; const c = perPath.get(key) || 0; if (n.includes('?') && c >= 3) continue; perPath.set(key, c + 1);
          seen.add(n); queue.push({ url: n, parent: node.url, depth: node.depth + 1 });
        }
      } catch (e) { rec.views[vp] = { error: String(e.message || e).slice(0, 100) }; }
      await page.close();
    }
    const base = Object.values(rec.views).find(v => v.sig);
    if (base) {
      Object.assign(rec, classify(base.sig, node.url, node.depth === 0), { title: base.title, h1: base.h1 });
      for (const vp of vps) { const v = rec.views[vp]; if (!v.sig) continue; v.findings = findings(rec.purpose, v, VIEW[vp].isMobile); v.score = Math.max(0, 100 - v.findings.reduce((s, x) => s + x.w, 0)); delete v.links; }
    }
    if (!base) rec.failed = Object.values(rec.views).map(v => v.error).filter(Boolean)[0] || '열지 못함';
    pages.push(rec); process.stdout.write(`${site.id} ${rec.purpose || '?'} ${node.url}\n`);
  }
  all.push({ site, pages });
}
await browser.close();

// ── 저장: JSON · 트리 보고 · page_tree.csv(주소마다 최신 한 줄) ───────────
fs.writeFileSync(path.join(OUT, `crawl_${stamp}.json`), JSON.stringify({ run_at: stamp, sites: all.map(a => ({ id: a.site.id, pages: a.pages })) }, null, 1));
const NAMES = { shop_product: '상품', shop_list: '상품 목록', form: '입력·신청', tool_app: '앱 화면', guide_doc: '안내·강의', landing: '소개', research: '연구 자료', contact: '문의' };
const treeFile = path.join(HERE, 'db', 'page_tree.csv'); const tree = readCsv(treeFile);
const byUrl = new Map(tree.rows.map(r => [r.url, r]));
let md = `# 페이지 트리 점검 ${stamp}\n\n목적은 화면 신호로 자동으로 알아본 것입니다(확신도 0~1). 점수는 목적별 기준(db/purpose_rules.csv)으로 뺀 값입니다.\n`;
for (const { site, pages } of all) {
  const counts = {}; pages.forEach(p => { counts[p.purpose] = (counts[p.purpose] || 0) + 1; });
  md += `\n## ${site.id} ${site.name} — ${pages.length}쪽 · ${Object.entries(counts).map(([k, v]) => `${NAMES[k] || k} ${v}`).join(' · ')}\n\n`;
  const kids = new Map(); pages.forEach(p => { if (!kids.has(p.parent)) kids.set(p.parent, []); kids.get(p.parent).push(p); });
  const line = (p, ind) => { const v = Object.entries(p.views); const sc = v.map(([vp, x]) => `${vp}:${x.score ?? '×'}`).join(' ');
    const rel = p.url.startsWith(site.scope) ? '/' + p.url.slice(site.scope.length) : p.url;
    md += `${'  '.repeat(ind)}- \`${rel}\` **${NAMES[p.purpose] || '?'}**(${p.confidence ?? '-'}) ${sc}${p.h1 ? ' — ' + p.h1.replace(/[|`]/g, ' ') : ''}\n`;
    (kids.get(p.url) || []).forEach(c => line(c, ind + 1)); };
  (kids.get('') || []).forEach(p => line(p, 0));
  md += `\n### 고칠 것 (점수 낮은 순)\n`;
  const rows = pages.flatMap(p => Object.entries(p.views).filter(([, v]) => v.findings && v.findings.length).map(([vp, v]) => ({ p, vp, v }))).sort((a, b) => a.v.score - b.v.score).slice(0, 12);
  if (!rows.length) md += '- 없음\n';
  for (const { p, vp, v } of rows) md += `- \`${p.url.slice(site.scope.length) || '/'}\` ${vp}px ${v.score}점: ${v.findings.map(f => f.msg).join(' · ').replace(/[`|]/g, "'")}\n`;
  const failed = pages.filter(p => p.failed);
  if (failed.length) { md += `\n### 이번에 열지 못한 쪽 (지난 값 유지)\n`; for (const p of failed) md += `- \`${p.url.slice(site.scope.length) || '/'}\` ${String(p.failed).replace(/[`|]/g, "'")}\n`; }
  for (const p of pages) {
    if (p.failed) continue; // 지난번에 잰 값을 지우지 않음
    const prev = byUrl.get(p.url) || {};
    const v390 = p.views[390] || {}, v1366 = p.views[1366] || {};
    byUrl.set(p.url, { site: site.id, url: p.url, parent: p.parent, depth: p.depth, clicks_from_start: p.depth, purpose: p.purpose || '', confidence: p.confidence ?? '', title: (p.title || '').replace(/\s+/g, ' '), last_seen: stamp.slice(0, 10),
      screens_390: v390.ux ? v390.ux.screens : (prev.screens_390 ?? ''), score_390: v390.score ?? prev.score_390 ?? '', score_1366: v1366.score ?? prev.score_1366 ?? '' });
  }
}
fs.writeFileSync(treeFile, [tree.head.join(','), ...[...byUrl.values()].sort((a, b) => (a.site + a.url).localeCompare(b.site + b.url)).map(r => tree.head.map(h => csvCell(r[h])).join(','))].join('\n') + '\n');
fs.writeFileSync(path.join(OUT, `tree_${stamp}.md`), md);
fs.writeFileSync(path.join(OUT, 'latest_tree.md'), md);
console.log('\n보고: ' + path.join(OUT, `tree_${stamp}.md`));
