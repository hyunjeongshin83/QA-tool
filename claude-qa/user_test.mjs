// MedIT 사용자 시험 — 화면의 양식을 찾아 "누가·무엇을 하려는지"부터 시험 계획을 세우고, 가상 값으로 실제처럼 눌러 본다.
// 쓰는 법: node claude-qa/user_test.mjs [--only T04] [--map "https://공개/=http://localhost:8801/"] [--out claude-qa/reports]
// 안전: 밖으로 나가는 요청(POST·PUT·다른 곳으로 보내기)은 모두 막고 "나갈 뻔한 것"만 적는다. mailto는 메일 앱을 열지 않고 내용만 읽는다.
//       값은 모두 가상(example-student 등)이며 실제 학생·환자 정보는 쓰지 않는다.
// 계획 알고리즘(P10·C28): ① 사용자(db/user_personas.csv)와 목표 ② 화면에서 할 일(양식) 찾기
//   ③ 양식마다 시험 만들기: 빈 채로 / 정상 / 필수 칸 하나씩 빼기 / 틀린 형식 / 긴 글·줄바꿈·콜론 / 서로 반대인 선택 / 휴대폰·PC 넘침
//   ④ 막고 돌려 보기 ⑤ 결과를 통과·고칠 것·사람 확인으로 나눔(실제 메일 발송·받은 메일 처리 등)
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
function readCsv(file) {
  const txt = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(x => x !== ''));
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}
const targets = readCsv(path.join(HERE, 'db', 'targets.csv')).filter(t => !ONLY.length || ONLY.includes(t.id));
const personas = readCsv(path.join(HERE, 'db', 'user_personas.csv'));

// 가상 값: 칸 이름·종류를 보고 고른다
const FAKE = { email: 'test-only@example.ac.kr', url: 'https://github.com/example-student/viberx-demo', tel: '', date: '2027-01-05', number: '3' };
const fakeFor = f => {
  if (FAKE[f.type] !== undefined && f.type !== 'tel') return FAKE[f.type];
  const n = f.name + ' ' + f.label;
  if (/github|깃허브/i.test(n) && /아이디|id/i.test(n)) return 'example-student';
  if (/저장소|repo|주소/i.test(n) && f.type !== 'email') return FAKE.url;
  if (/메일|mail/i.test(n)) return FAKE.email;
  if (/이름|name/i.test(n)) return '가상학생';
  if (/전화|phone|tel/i.test(n)) return '';
  return '예시 데이터로 만드는 화면';
};

async function scanForms(p) {
  return p.evaluate(() => [...document.querySelectorAll('form')].map((f, fi) => [f, fi]).filter(([f]) => f.offsetParent || f.getClientRects().length).map(([f, fi]) => {
    const fields = []; const seen = new Set();
    for (const el of f.elements) {
      if (!el.name || ['submit', 'button', 'hidden', 'reset'].includes(el.type) || seen.has(el.name + el.type)) continue;
      if (el.closest('[aria-hidden="true"]') || el.tabIndex === -1) continue; // 사람이 못 보는 칸(스팸 막이)은 비워 둔다
      const lab = (el.labels && el.labels[0] ? el.labels[0].innerText : (el.closest('fieldset')?.querySelector('legend')?.innerText || el.placeholder || '')).trim().slice(0, 40);
      if (el.type === 'radio' || el.type === 'checkbox') { seen.add(el.name + el.type);
        const opts = [...f.querySelectorAll(`[name="${CSS.escape(el.name)}"]`)].map(o => o.value);
        fields.push({ name: el.name, type: el.type, required: [...f.querySelectorAll(`[name="${CSS.escape(el.name)}"]`)].some(o => o.required), label: lab, opts });
      } else { seen.add(el.name + el.type); fields.push({ name: el.name, type: el.type || el.tagName.toLowerCase(), required: el.required, label: lab, tag: el.tagName.toLowerCase() }); }
    }
    const sub = f.querySelector('[type=submit],button:not([type])');
    return { index: fi, id: f.id, fields, submit: sub ? (sub.innerText || sub.value || '').trim().slice(0, 30) : '' };
  }));
}

// 서로 반대인 선택: 같은 그룹 안에서 앞 번호가 같은 체크박스(예: "4. 켬" / "4. 못 켬")
const conflicts = fd => { const by = {}; for (const v of fd.opts || []) { const m = String(v).match(/^\s*(\d+)\./); if (m) (by[m[1]] = by[m[1]] || []).push(v); }
  return Object.values(by).filter(a => a.length > 1); };

function plan(form) {
  const C = []; const req = form.fields.filter(f => f.required);
  if (req.length) C.push({ id: 'empty', why: '빈 채로 누르면 막혀야 해요', expect: 'blocked' });
  C.push({ id: 'happy', why: '가상 값으로 다 채우면 보내져야 하고, 나갈 내용에 모든 칸이 들어가야 해요', expect: 'sent' });
  for (const f of req) C.push({ id: 'miss:' + f.name, why: `"${f.label || f.name}" 칸을 비우면 막혀야 해요`, expect: 'blocked', skip: f.name });
  for (const f of form.fields.filter(f => ['email', 'url'].includes(f.type))) C.push({ id: 'bad:' + f.name, why: `"${f.label || f.name}"에 틀린 형식을 넣으면 막혀야 해요`, expect: 'blocked', bad: f.name });
  if (form.fields.some(f => f.tag === 'textarea')) C.push({ id: 'long', why: '긴 글·줄바꿈·콜론을 넣어도 다른 칸 내용이 섞이지 않아야 해요', expect: 'sent', long: true });
  for (const f of form.fields.filter(f => f.type === 'checkbox')) for (const pair of conflicts(f)) C.push({ id: 'conflict:' + f.name, why: `"${pair.join('" / "')}"는 함께 고를 수 없어야 해요`, expect: 'exclusive', name: f.name, pair });
  return C;
}

async function runCase(b, url, vw, form, c) {
  const p = await b.newPage(); await p.setViewport(vw === 390 ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1366, height: 900 });
  const out = { sent: [], blockedNet: [], errs: [] };
  p.on('pageerror', e => out.errs.push(String(e.message).slice(0, 120)));
  await p.setRequestInterception(true);
  let armed = false; const home = new URL(url).origin;
  p.on('request', r => { const u = r.url();
    if (u.startsWith('mailto:')) { out.sent.push(u); return r.abort(); }
    if (r.method() !== 'GET') { out.blockedNet.push(r.method() + ' ' + new URL(u).host); return r.abort(); }
    // 양식을 채운 뒤에는 GET 으로 보내는 양식(주소 뒤 ?값)과 다른 곳으로 가는 ?값 요청도 막는다
    if (armed) { let x; try { x = new URL(u); } catch { return r.abort(); }
      if ((r.isNavigationRequest() && r.frame() === p.mainFrame()) || (x.search && x.origin !== home)) { out.blockedNet.push('GET ' + x.host + (r.isNavigationRequest() ? ' (양식 이동)' : '')); return r.abort(); } }
    r.continue(); });
  const cdp = await p.target().createCDPSession(); await cdp.send('Page.enable');
  cdp.on('Page.frameRequestedNavigation', e => { if (e.url.startsWith('mailto:') && !out.sent.includes(e.url)) out.sent.push(e.url); });
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
  const fake = Object.fromEntries(form.fields.map(f => [f.name, fakeFor(f)]));
  armed = true;
  const r = await p.evaluate((fi, fields, fake, c) => {
    const f = document.querySelectorAll('form')[fi]; const q = n => [...f.querySelectorAll(`[name="${CSS.escape(n)}"]`)];
    if (c.id !== 'empty') for (const fd of fields) {
      if (fd.name === c.skip) continue;
      const els = q(fd.name);
      if (fd.type === 'radio') { els[0].checked = true; continue; }
      if (fd.type === 'checkbox') { els.forEach((e, i) => { if (fd.required || i === 0) e.checked = true; }); continue; }
      let v = fake[fd.name]; if (c.bad === fd.name) v = 'not-a-valid-value';
      if (c.long && els[0].tagName === 'TEXTAREA') v = '첫 줄\n' + fields[0].name + ': 끼어든 줄\n' + '긴 글 '.repeat(80);
      if (v === '' && fd.required) v = '010-0000-0000';
      els[0].value = v; els[0].dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (c.expect === 'exclusive') { const els = q(c.name).filter(e => c.pair.includes(e.value)); els.forEach(e => { e.checked = false; }); els.forEach(e => e.click()); return { both: els.every(e => e.checked) }; }
    const valid = f.checkValidity(); if (valid) f.requestSubmit(); return { valid };
  }, form.index, form.fields, fake, c);
  await new Promise(res => setTimeout(res, 1500));
  out.scrollW = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  await p.close();
  let ok, note = '';
  if (c.expect === 'blocked') { ok = r.valid === false && !out.sent.length && !out.blockedNet.length; note = ok ? '막힘' : '막히지 않음'; }
  else if (c.expect === 'exclusive') { ok = !r.both; note = ok ? '하나만 남음' : '둘 다 골라짐'; }
  else {
    ok = r.valid && (out.sent.length > 0 || out.blockedNet.length > 0) && !out.errs.length;
    if (out.sent[0]) { const u = new URL(out.sent[0]); const body = u.searchParams.get('body') || '';
      const lines = body.split('\n'); const keyLines = form.fields.map(fd => lines.filter(l => l.startsWith(fd.name + ':')).length);
      const missing = form.fields.filter((fd, i) => keyLines[i] === 0 && fd.type !== 'checkbox').map(fd => fd.name);
      const dup = form.fields.filter((fd, i) => keyLines[i] > 1).map(fd => fd.name);
      if (missing.length) { ok = false; note += `빠진 칸 ${missing.join('·')} · `; }
      if (dup.length) { ok = false; note += `같은 칸이 두 번 나옴(줄바꿈 글이 섞임): ${dup.join('·')} · `; }
      if (out.sent[0].length > 2000) note += `메일 주소 길이 ${out.sent[0].length}자(일부 메일 앱은 2000자 넘으면 잘림) · `;
      note += `메일 제목 "${(u.searchParams.get('subject') || '').slice(0, 40)}"`;
    } else if (out.blockedNet.length) note += '밖으로 보내는 요청을 막음: ' + [...new Set(out.blockedNet)].join(', ');
    else note += '보낸 흔적 없음';
    if (out.errs.length) note += ' · 오류 ' + out.errs[0];
  }
  if (out.scrollW) { ok = false; note += ' · 가로 넘침'; }
  return { ok, note };
}

const b = await puppeteer.launch({ args: ['--no-sandbox'] });
fs.mkdirSync(OUT, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/:/g, '');
const md = [`# 사용자 시험 ${stamp}`, '', '실제로 보내지 않아요. 밖으로 나가는 요청은 막고 나갈 뻔한 내용만 읽어요. 값은 모두 가상이에요.', ''];
const csv = [];
for (const t of targets) {
  const url = mapUrl(t.url); const per = personas.filter(x => x.targets.split('|').includes(t.id));
  let forms = [];
  { const p = await b.newPage(); await p.setRequestInterception(true); p.on('request', r => (r.method() === 'GET' && !r.url().startsWith('mailto:')) ? r.continue() : r.abort());
    try { await p.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }); forms = await scanForms(p); } catch (e) { md.push(`## ${t.id} ${t.app}`, '', '열지 못함: ' + e.message.slice(0, 80), ''); } await p.close(); }
  forms = forms.filter(f => f.fields.length);
  if (!forms.length) continue;
  md.push(`## ${t.id} ${t.app}`, '');
  for (const u of per) md.push(`- **사용자 ${u.id}:** ${u.who} · 목표: ${u.goal} · ${u.device} · ${u.constraints}`);
  if (!per.length) { md.push('- **사용자:** db/user_personas.csv 에 아직 없음. 계획만 세우고 누르지 않아요(사람이 사용자를 정해 넣으면 돌려요).', '');
    for (const f of forms) { md.push(`### 양식 ${f.index + 1} 계획`, ''); for (const c of plan(f)) md.push(`- ${c.id}: ${c.why}`); md.push(''); } continue; }
  md.push('');
  for (const f of forms) {
    const C = plan(f); md.push(`### 양식 ${f.index + 1}${f.id ? ' #' + f.id : ''} · 칸 ${f.fields.length}개 · 단추 "${f.submit}"`, '', '| 시험 | 왜 | 390 | 1366 |', '|---|---|---|---|');
    let pass = 0, n = 0;
    for (const c of C) { const res = [];
      for (const vw of [390, 1366]) { const r = await runCase(b, url, vw, f, c); res.push(r); n++; if (r.ok) pass++; csv.push([stamp, t.id, f.index + 1, c.id, vw, r.ok ? 'pass' : 'fail', r.note.replace(/[\n,]/g, ' ')]); }
      md.push(`| ${c.id} | ${c.why} | ${res[0].ok ? '통과' : '고칠 것'}: ${res[0].note} | ${res[1].ok ? '통과' : '고칠 것'}: ${res[1].note} |`); }
    md.push('', `점수 ${Math.round(pass / n * 100)}점 (${pass}/${n})`, '', '사람 확인: 실제 메일 앱에서 보내지는지, 받은 메일이 등록 명단·DB에 들어가는지는 이 시험 밖이에요(받는 쪽 처리 시험은 저장소 밖에서 따로 돌려요).', '');
    console.log(`${t.id} 양식${f.index + 1} ${pass}/${n}`);
  }
}
await b.close();
fs.writeFileSync(path.join(OUT, 'user_test_latest.md'), md.join('\n'));
const db = path.join(HERE, 'db', 'user_test_runs.csv');
if (!fs.existsSync(db)) fs.writeFileSync(db, 'run,target,form,case,width,result,note\n');
fs.appendFileSync(db, csv.map(r => r.join(',')).join('\n') + (csv.length ? '\n' : ''));
console.log('보고: ' + path.join(OUT, 'user_test_latest.md'));
