// MedIT Claude QA — 최신 화면(UX) 웹 표준 기능이 어느 브라우저에서 되는지 공식 데이터로 확인해 db/web_features_watch.csv 를 갱신한다.
// 쓰는 법:  node claude-qa/web_features_scout.mjs [--dry] [--data 경로/data.json]
// 출처: W3C WebDX 커뮤니티 그룹의 web-features 패키지(Apache-2.0, 무료·키 없음). webstatus.dev 와 MDN 의 Baseline 표시가 이 데이터를 씀.
// 받는 곳: jsDelivr 의 data.json → 막히면 npm 레지스트리 묶음(tgz)을 받아 data.json 만 꺼냄.
// 규칙: 목록만 갱신한다. 사이트 코드를 스스로 바꾸지 않는다. Baseline 이 아닌 기능은 '없어도 그대로 동작하는 덤'(점진 향상)으로만 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CSV = path.join(HERE, 'db', 'web_features_watch.csv');
const DRY = process.argv.includes('--dry');
const di = process.argv.indexOf('--data');
const UA = { 'user-agent': 'medit-claude-qa-web-features' };

// 지켜볼 기능: [web-features id, 쓰는 곳, MedIT 에서 쓰는 법]
const WATCH = [
  ['details', '접기', '"자세히 보기" 접기의 바탕. 스크립트 없이도 열고 닫힘'],
  ['details-content', '접기', '::details-content 로 접힌 글을 부드럽게 여닫기(C26)'],
  ['interpolate-size', '접기', '높이 auto 까지 애니메이션. 모르는 브라우저는 애니메이션 없이 여닫힘'],
  ['calc-size', '접기', 'interpolate-size 대신 쓸 수 있는 높이 계산'],
  ['details-name', '접기', '하나 열면 나머지 닫히는 접기. 화면 확대 사용자에게 불편해 기본은 쓰지 않음'],
  ['hidden-until-found', '접기', '직접 만든 접기에서 Ctrl+F 로 찾으면 펼쳐지게'],
  ['transition-behavior', '접기', 'content-visibility 처럼 끊기는 값도 애니메이션 끝까지 유지'],
  ['starting-style', '애니메이션', '처음 나타날 때 시작 모양 정하기'],
  ['content-visibility', '성능', '화면 밖 단락 그리기 미루기'],
  ['popover', '떠 있는 창', '도움말·메뉴를 스크립트 적게 띄우기'],
  ['dialog', '떠 있는 창', '대화창'],
  ['invoker-commands', '떠 있는 창', 'commandfor 로 단추가 창을 열고 닫기'],
  ['anchor-positioning', '떠 있는 창', '도움말을 단추 옆에 붙이기'],
  ['view-transitions', '화면 전환', '쪽이 바뀔 때 부드럽게'],
  ['scroll-driven-animations', '애니메이션', '스크롤에 맞춘 효과(움직임 줄이기 설정 존중)'],
  ['container-queries', '반응형', '상자 폭에 맞춘 배치'],
  ['has', '반응형', ':has() 로 부모 모양 바꾸기'],
  ['text-wrap-balance', '글', '제목 줄바꿈 고르게'],
  ['text-wrap-pretty', '글', '본문 끝줄 한 글자 남지 않게']
];

function untarOne(buf, want) { // tar 안에서 파일 하나 꺼내기
  for (let o = 0; o + 512 <= buf.length;) {
    const name = buf.subarray(o, o + 100).toString().replace(/\0.*$/s, '');
    if (!name) break;
    const size = parseInt(buf.subarray(o + 124, o + 136).toString().replace(/\0.*$/s, '').trim() || '0', 8);
    if (name === want) return buf.subarray(o + 512, o + 512 + size);
    o += 512 + Math.ceil(size / 512) * 512;
  }
  return null;
}
async function loadData() {
  if (di > 0) return JSON.parse(fs.readFileSync(process.argv[di + 1], 'utf8'));
  try { const r = await fetch('https://cdn.jsdelivr.net/npm/web-features/data.json', { headers: UA }); if (r.ok) return await r.json(); } catch (e) {}
  const meta = await (await fetch('https://registry.npmjs.org/web-features/latest', { headers: UA })).json();
  const tgz = Buffer.from(await (await fetch(meta.dist.tarball, { headers: UA })).arrayBuffer());
  const f = untarOne(zlib.gunzipSync(tgz), 'package/data.json');
  if (!f) throw new Error('data.json 을 찾지 못함');
  const j = JSON.parse(f.toString()); j.__version = meta.version; return j;
}

const data = await loadData();
const today = new Date().toISOString().slice(0, 10);
const old = fs.existsSync(CSV) ? Object.fromEntries(fs.readFileSync(CSV, 'utf8').replace(/^\uFEFF/, '').trim().split('\n').slice(1).map(l => [l.split(',')[0], l.split(',')[2]])) : {};
const esc = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
const head = ['id', 'area', 'baseline', 'baseline_since', 'chrome', 'firefox', 'safari', 'safari_ios', 'use_in_medit', 'checked_at'];
const rows = [], changed = [];
for (const [id, area, use] of WATCH) {
  const f = data.features[id]; if (!f || !f.status) { rows.push([id, area, 'unknown', '', '', '', '', '', use, today]); continue; }
  const st = f.status, s = st.support || {};
  const b = st.baseline === 'high' ? 'widely' : st.baseline === 'low' ? 'newly' : 'limited';
  if (old[id] && old[id] !== b) changed.push(`${id}: ${old[id]} → ${b}`);
  rows.push([id, area, b, st.baseline_low_date || '', s.chrome || '', s.firefox || '', s.safari || '', s.safari_ios || '', use, today]);
}
const out = '\uFEFF' + head.join(',') + '\n' + rows.map(r => r.map(esc).join(',')).join('\n') + '\n';
console.log(`web-features ${data.__version || ''}: ${rows.length}개 확인` + (changed.length ? `, 바뀐 것 ${changed.length}개\n  ` + changed.join('\n  ') : ', 바뀐 것 없음'));
if (!DRY) fs.writeFileSync(CSV, out);
