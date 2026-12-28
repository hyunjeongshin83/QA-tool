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
  input_no_label: { auto: 'ask', native: 'Android: contentDescription/labelFor · iOS: accessibilityLabel', why: '입력칸에 이름(label·aria-label)이 없어 화면 읽기가 「편집 상자」로만 읽는다(placeholder 만으로는 부족)', fix: '<label for>·감싼 <label>·aria-label 중 하나로 이름을 단다' },
  click_no_role: { auto: 'ask', native: 'Android: Button 클래스/ACTION_CLICK · iOS: UIAccessibilityTraitButton', why: 'div·span 에 onclick 만 있고 role·tabindex 가 없어 화면 읽기가 단추로 안 읽고 키보드로도 못 간다', fix: '<button> 으로 바꾸거나 role="button" tabindex="0" 과 키보드(Enter·Space) 처리를 더한다' },
  html_no_lang: { auto: 'safe', native: 'Android: 로케일 · iOS: 언어 자동 전환', why: '<html> 에 lang 이 없어 화면 읽기가 읽는 언어를 잘못 고른다(한국어 글을 영어 발음으로 읽음)', fix: '<html lang="ko"> (영어 화면은 en)' },
  tabindex_positive: { auto: 'ask', native: 'Android/iOS: 시각 순서를 따라 읽음', why: 'tabindex 가 0 보다 커서 읽는 순서·이동 순서가 화면 순서와 어긋난다', fix: 'tabindex="0" 이나 제거하고 문서 순서를 화면 순서에 맞춘다' },
  heading_skip: { auto: 'ask', native: 'Android: accessibilityHeading · iOS: Heading 로터', why: '제목 단계가 건너뛴다(h1 다음 h3) — 화면 읽기의 「제목으로 이동」이 구조를 잘못 알려 준다', fix: '단계를 하나씩(h1→h2→h3)' },
  vague_link: { auto: 'ask', native: 'Android: 링크 목록 · iOS: 링크 로터', why: '「더보기」「여기」「클릭」처럼 목록으로 모아 읽으면 뜻을 알 수 없는 링크 글', fix: '「복약 기록 더보기」처럼 대상을 글에 넣는다' },
  aria_hidden_focusable: { auto: 'ask', native: 'Android: importantForAccessibility=no 인데 초점 가능', why: 'aria-hidden="true" 인 곳 안에 초점이 가는 요소(링크·단추·입력)가 있어 화면 읽기에는 안 보이고 키보드는 들어간다', fix: 'aria-hidden 을 빼거나 요소에 tabindex="-1" 과 inert' },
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
  // (정규식 한 방은 1MB 파일에서 멈춘다 — 「{」를 하나씩 찾아 앞뒤 짧은 창만 본다)
  for (let i = txt.indexOf('{'); i >= 0; i = txt.indexOf('{', i + 1)) {
    const close = txt.indexOf('}', i); if (close < 0) break;
    const body = txt.slice(i + 1, close);
    if (body.length > 400 || body.includes('{') || !/(?:width|height)\s*:/i.test(body)) continue;
    const from = Math.max(txt.lastIndexOf('}', i), txt.lastIndexOf('>', i), txt.lastIndexOf(';', i), i - 200) + 1;
    const sel = txt.slice(from, i).trim();
    if (!sel || sel.startsWith('@') || /[(=]/.test(sel)) continue;
    if (!/(^|[\s,.#>])(a|button|btn|close|dot|x|tab|chip|icon|burger|toggle)([\s,.#:>\[-]|$)|btn|button|close|-dot|burger/i.test(sel)) continue;
    const dims = [...body.matchAll(/(?:^|[;\s])(?:min-)?(width|height)\s*:\s*(\d+(?:\.\d+)?)px/gi)].filter(d => parseFloat(d[2]) >= 1 && parseFloat(d[2]) < 44);
    if (dims.length) add('small_tap', from, sel + ' { ' + dims.map(d => d[0].replace(/^[;\s]+/, '')).join('; ') + ' }');
  }
  if (!isCss) {
    // img_noalt
    for (const m of txt.matchAll(/<img\b[^>]*>/gi)) if (!/\salt\s*=/.test(m[0])) add('img_noalt', m.index, m[0]);
    // unnamed : 안이 비었거나 svg/img 뿐인 단추에 aria-label·title 이 없음
    for (const m of txt.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
      const inner = m[2].replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<img\b[^>]*>/gi, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|\s/g, '');
      const id = (m[1].match(/\sid\s*=\s*["']([^"']+)["']/) || [])[1];
      const jsFilled = id && new RegExp(`["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']\\s*\\)\\s*\\.(textContent|innerHTML|innerText)\\s*=`).test(txt);
      if (!inner && !jsFilled && !/aria-label(ledby)?\s*=|\stitle\s*=/.test(m[1])) add('unnamed', m.index, m[0]);
    }
    // dup_label
    const seen = new Map();
    for (const m of txt.matchAll(/aria-label\s*=\s*(["'])(.*?)\1/gi)) {
      const k = m[2].trim().toLowerCase(); if (!k) continue;
      (seen.get(k) || seen.set(k, []).get(k)).push(m.index);
    }
    for (const [k, idxs] of seen) if (idxs.length > 1) for (const i of idxs.slice(1)) add('dup_label', i, `aria-label="${k}" (${idxs.length}곳)`, { count: idxs.length });
    // html_no_lang
    { const m = docHtmlTag(txt); if (m && !/\slang\s*=/.test(m[0])) add('html_no_lang', m.index, m[0]); }
    // click_no_role : div·span·li·td 에 onclick 만
    for (const m of txt.matchAll(/<(div|span|li|td|p)\b[^>]*\sonclick\s*=[^>]*>/gi)) if (!/\srole\s*=/.test(m[0]) || !/\stabindex\s*=/.test(m[0])) add('click_no_role', m.index, m[0]);
    // tabindex_positive
    for (const m of txt.matchAll(/\stabindex\s*=\s*["']?([1-9]\d*)/gi)) add('tabindex_positive', m.index, m[0]);
    // heading_skip : 문서 순서로 h1~h6 단계가 2 이상 뛰면
    { let prev = 0; for (const m of maskBlocks(txt).matchAll(/<h([1-6])\b/gi)) { const n = +m[1]; if (prev && n > prev + 1) add('heading_skip', m.index, `h${prev} → h${n}`); prev = n; } }
    // vague_link
    for (const m of txt.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
      const t = m[1].replace(/<[^>]+>/g, '').trim();
      if (/^(더\s?보기|여기|클릭|click here|here|more|read more|자세히|바로가기)$/i.test(t) && !/aria-label\s*=/.test(m[0])) add('vague_link', m.index, m[0]);
    }
    // aria_hidden_focusable : 태그만 찾고, 같은 이름의 닫는 태그까지 최대 2000자만 본다(큰 파일에서 느려지지 않게)
    for (const m of txt.matchAll(/<(\w+)\b[^>]*aria-hidden\s*=\s*["']true["'][^>]*>/gi)) {
      if (/\stabindex\s*=\s*["']-1|\sinert\b/.test(m[0])) continue;
      const end = txt.indexOf(`</${m[1]}>`, m.index + m[0].length);
      const inner = txt.slice(m.index + m[0].length, end < 0 ? m.index + 2000 : Math.min(end, m.index + 2000));
      if (/^(a|button|input)$/i.test(m[1]) || /<(a|button|input|select|textarea)\b/i.test(inner)) add('aria_hidden_focusable', m.index, m[0]);
    }
    // input_no_label
    const labelFor = new Set([...txt.matchAll(/<label\b[^>]*\s(?:for|htmlFor)\s*=\s*["']([^"']+)["']/gi)].map(x => x[1]));
    for (const m of txt.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
      const tag = m[0]; if (/type\s*=\s*["'](hidden|submit|button|reset|image)["']/i.test(tag)) continue;
      if (/aria-label(ledby)?\s*=|\stitle\s*=/.test(tag)) continue;
      const id = (tag.match(/\sid\s*=\s*["']([^"']+)["']/) || [])[1];
      if (id && labelFor.has(id)) continue;
      if (txt.lastIndexOf('<label', m.index) > txt.lastIndexOf('</label>', m.index)) continue;
      add('input_no_label', m.index, tag);
    }
    // form_no_consent : 가입·비밀번호 새로 만들기 양식에 체크박스가 없음
    for (const m of txt.matchAll(/<form\b[\s\S]*?<\/form>/gi)) {
      const f = m[0];
      const signup = /autocomplete\s*=\s*["']new-password|회원가입|sign\s*-?up|join\s*us/i.test(f) && /type\s*=\s*["']password/i.test(f);
      if (signup && !/type\s*=\s*["']checkbox/i.test(f)) add('form_no_consent', m.index, f.slice(0, 120));
    }
  }
  return out;
}

// <html> 문서 태그는 파일 맨 앞쪽의 첫 것만 본다 — 주석·스크립트 문자열 안의 「<html …>」는 문서 태그가 아니다
export function docHtmlTag(txt) {
  const m = /<html\b[^>]*>/i.exec(txt);
  if (!m) return null;
  const before = txt.slice(0, m.index);
  if (/<(script|body|head)\b/i.test(before)) return null;
  return m;
}
// <script>·<style> 안을 같은 길이의 공백으로 가려, 글자 위치(줄 번호)는 그대로 두고 문서 구조만 본다
export function maskBlocks(txt) {
  return txt.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, m => m.replace(/[^\n]/g, ' '));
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
  if (rules.includes('html_no_lang')) {
    const m = docHtmlTag(txt);
    if (m && !/\slang\s*=/.test(m[0])) { n++; const a = m[0].slice(5, -1); txt = txt.slice(0, m.index) + `<html lang="${/[가-힣]/.test(txt) ? 'ko' : 'en'}"${a}>` + txt.slice(m.index + m[0].length); }
  }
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
  const target = path.resolve(dir);
  const files = fs.statSync(target).isFile() ? [target] : walk(target);
  let all = [];
  for (const f of files) all.push(...scanText(path.relative(path.resolve(dir), f), fs.readFileSync(f, 'utf8'), { floor }));
  if (only.length) all = all.filter(x => only.includes(x.rule));
  if (apply) {
    const rules = only.filter(r => RULES[r] && RULES[r].auto === 'safe');
    if (!rules.length) { console.error('--apply 는 --rules 에 auto=safe 규칙(dead_hash, small_font, html_no_lang)을 직접 적어야 합니다.'); process.exit(2); }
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
