// QA-tool 코드 점검기 — 앱 저장소의 소스(HTML·CSS)를 읽어 run_qa.mjs 가 화면에서 잡는 것과 같은 종류를 「파일:줄」로 짚는다.
// 쓰는 법:
//   node claude-qa/code_scan.mjs <폴더> [--json] [--rules a,b] [--floor 12]
//   node claude-qa/code_scan.mjs <폴더> --apply --rules dead_hash,small_font   (기계적으로 안전한 것만 고침)
// 기본은 읽기만 한다(고치지 않음). --apply 는 rules 에 이름을 준 것만, 그 중 auto=safe 인 규칙만 고친다.
// 의존성 없음(node 18+). 읽기 전용 기본 · 네트워크 안 씀.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RULES = {
  dead_hash:   { auto: 'safe', why: 'href="#" 만 있고 동작이 없는 링크 — 눌러도 아무 일이 없거나 맨 위로 튄다', fix: 'href 를 빼거나(동작이 스크립트로 붙는 자리) 단추(<button>)로 바꾼다' },
  small_font:  { auto: 'safe', why: '글자가 너무 작다(휴대폰 12px · PC 11px 미만)', fix: '바닥 크기로 올린다(보이는 변경이라 눈으로 한 번 확인)' },
  small_tap:   { auto: 'ask',  why: '단추·링크 크기가 44px 미만으로 정해져 있다', fix: '눌리는 면적을 44px 로(점 모양 같은 겉모양은 ::before 로 따로)' },
  img_noalt:   { auto: 'ask',  why: '그림에 alt 가 없다', fix: '뜻 있는 그림은 설명, 장식은 alt=""' },
  unnamed:     { auto: 'ask',  why: '글자 없이 아이콘만 있는 단추에 이름(aria-label)이 없다', fix: 'aria-label 로 하는 일을 적는다' },
  dup_label:   { auto: 'ask',  why: '같은 이름(aria-label)이 여러 곳에 있어 스크린리더에서 구분이 안 된다', fix: '무엇을 닫는지 등 대상을 이름에 넣는다' },
  form_no_consent: { auto: 'ask', why: '가입·계정을 만드는 양식에 동의 칸(체크박스)이 없다', fix: '약관·개인정보 동의를 받거나 동의를 받는 화면으로 잇는다(저장 방식이 걸려 사람이 정한다)' },
};

const lineOf = (txt, idx) => txt.slice(0, idx).split('\n').length;
const snip = s => s.replace(/\s+/g, ' ').trim().slice(0, 100);

export function scanText(file, txt, { floor = 12 } = {}) {
  const out = []; const add = (rule, idx, text, extra = {}) => out.push({ file, line: lineOf(txt, idx), rule, auto: RULES[rule].auto, text: snip(text), ...extra });
  const isCss = /\.css$/i.test(file);
  // dead_hash : <a ... href="#" ...>  (onclick·role·data-* 로 동작이 붙은 것은 제외)
  if (!isCss) for (const m of txt.matchAll(/<a\b[^>]*>/gi)) {
    const tag = m[0];
    if (/\shref\s*=\s*(["'])#\1/.test(tag) && !/\sonclick\s*=|\srole\s*=|\sdata-[\w-]+\s*=|\sid\s*=/.test(tag)) add('dead_hash', m.index, tag);
  }
  // small_font : font-size: Npx (11px 미만은 어디서나, floor 미만은 'mobile' 표시)
  for (const m of txt.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    const n = parseFloat(m[1]); if (n < floor) add('small_font', m.index, m[0], { value: n, floor });
  }
  // small_tap : 단추·링크처럼 보이는 선택자 규칙이 width/height 를 1~43px 로 정함
  for (const m of txt.matchAll(/([^{}<>]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim(), body = m[2];
    if (!/(^|[\s,.#>])(a|button|btn|close|dot|x|tab|chip|icon|burger|toggle)([\s,.#:>\[-]|$)|btn|button|close|-dot|burger/i.test(sel)) continue;
    if (/^@|^\s*$/.test(sel)) continue;
    const dims = [...body.matchAll(/(?:^|[;\s])(?:min-)?(width|height)\s*:\s*(\d+(?:\.\d+)?)px/gi)].filter(d => parseFloat(d[2]) >= 1 && parseFloat(d[2]) < 44);
    if (dims.length) add('small_tap', m.index, sel + ' { ' + dims.map(d => d[0].replace(/^[;\s]+/, '')).join('; ') + ' }');
  }
  if (!isCss) {
    // img_noalt
    for (const m of txt.matchAll(/<img\b[^>]*>/gi)) if (!/\salt\s*=/.test(m[0])) add('img_noalt', m.index, m[0]);
    // unnamed : 안이 비었거나 svg/img 뿐인 단추에 aria-label·title 이 없음
    for (const m of txt.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const inner = m[2].replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<img\b[^>]*>/gi, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|\s/g, '');
      if (!inner && !/aria-label(ledby)?\s*=|\stitle\s*=/.test(m[1])) add('unnamed', m.index, m[0]);
    }
    // dup_label
    const seen = new Map();
    for (const m of txt.matchAll(/aria-label\s*=\s*(["'])(.*?)\1/gi)) {
      const k = m[2].trim().toLowerCase(); if (!k) continue;
      (seen.get(k) || seen.set(k, []).get(k)).push(m.index);
    }
    for (const [k, idxs] of seen) if (idxs.length > 1) for (const i of idxs.slice(1)) add('dup_label', i, `aria-label="${k}" (${idxs.length}곳)`, { count: idxs.length });
    // form_no_consent : 가입·비밀번호 새로 만들기 양식에 체크박스가 없음
    for (const m of txt.matchAll(/<form\b[\s\S]*?<\/form>/gi)) {
      const f = m[0];
      const signup = /autocomplete\s*=\s*["']new-password|회원가입|sign\s*-?up|join\s*us/i.test(f) && /type\s*=\s*["']password/i.test(f);
      if (signup && !/type\s*=\s*["']checkbox/i.test(f)) add('form_no_consent', m.index, f.slice(0, 120));
    }
  }
  return out;
}

const SKIP = new Set(['node_modules', '.git', 'vendor', 'dist', 'build', 'reports', 'test', 'fixtures']);
export function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files); else if (/\.(html?|css)$/i.test(e.name)) files.push(p);
  }
  return files;
}

// 안전한 기계 수정. 돌려주는 값: 바뀐 개수
export function applyFixes(txt, rules, { floor = 12 } = {}) {
  let n = 0;
  if (rules.includes('dead_hash')) txt = txt.replace(/<a\b[^>]*>/gi, tag => {
    if (/\shref\s*=\s*(["'])#\1/.test(tag) && !/\sonclick\s*=|\srole\s*=|\sdata-[\w-]+\s*=|\sid\s*=/.test(tag)) { n++; return tag.replace(/\s+href\s*=\s*(["'])#\1/i, ''); }
    return tag;
  });
  if (rules.includes('small_font')) txt = txt.replace(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi, (m, v) => parseFloat(v) < floor ? (n++, `font-size:${floor}px`) : m);
  return [txt, n];
}

function main() {
  const a = process.argv.slice(2);
  const dir = a.find(x => !x.startsWith('--') && a[a.indexOf(x) - 1] !== '--rules' && a[a.indexOf(x) - 1] !== '--floor');
  if (!dir) { console.error('쓰는 법: node claude-qa/code_scan.mjs <폴더> [--json] [--rules a,b] [--floor 12] [--apply]'); process.exit(2); }
  const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const floor = parseFloat(opt('--floor', '12')); const only = (opt('--rules', '') || '').split(',').filter(Boolean);
  const apply = a.includes('--apply');
  const files = walk(path.resolve(dir));
  let all = [];
  for (const f of files) all.push(...scanText(path.relative(path.resolve(dir), f), fs.readFileSync(f, 'utf8'), { floor }));
  if (only.length) all = all.filter(x => only.includes(x.rule));
  if (apply) {
    const rules = only.filter(r => RULES[r] && RULES[r].auto === 'safe');
    if (!rules.length) { console.error('--apply 는 --rules 에 auto=safe 규칙(dead_hash, small_font)을 직접 적어야 합니다.'); process.exit(2); }
    let total = 0;
    for (const f of files) { const t = fs.readFileSync(f, 'utf8'); const [u, n] = applyFixes(t, rules, { floor }); if (n) { fs.writeFileSync(f, u); total += n; console.log(`고침 ${n}곳  ${path.relative(path.resolve(dir), f)}`); } }
    console.log(`합계 ${total}곳 고침 — 사용자에게 보이는 변경이므로 화면을 열어 확인하고 run_qa.mjs 로 다시 재세요.`); return;
  }
  if (a.includes('--json')) { console.log(JSON.stringify({ files: files.length, findings: all }, null, 1)); return; }
  const by = {}; for (const x of all) (by[x.rule] ||= []).push(x);
  console.log(`파일 ${files.length}개 · 지적 ${all.length}건\n`);
  for (const [r, xs] of Object.entries(by)) {
    console.log(`■ ${r} (${xs.length}) [고침: ${RULES[r].auto === 'safe' ? '기계로 가능(--apply)' : '사람이 확인'}] — ${RULES[r].why}\n   → ${RULES[r].fix}`);
    for (const x of xs.slice(0, 15)) console.log(`   ${x.file}:${x.line}  ${x.text}`);
    if (xs.length > 15) console.log(`   … 외 ${xs.length - 15}건`);
    console.log();
  }
  if (all.length) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
