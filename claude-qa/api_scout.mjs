// MedIT Claude QA — 점검에 쓸 만한 무료 도구·API를 찾아 db/api_catalog.csv 를 갱신한다.
// 쓰는 법:  node claude-qa/api_scout.mjs [--dry]
// 찾는 곳(키·돈 필요 없음): npm 레지스트리 검색 API, GitHub 저장소 검색 API(GITHUB_TOKEN 이 있으면 씀, 없으면 시간당 60회).
// 규칙:
//  - 새로 찾은 것은 status=candidate 로만 더한다. 스스로 켜지 않는다(설치·실행 안 함).
//  - 켜기(enabled)는 Claude 실행이 README·라이선스·사용량을 읽고 판단한 뒤 이 CSV 와 워크플로를 PR 로 고칠 때만.
//  - cost=paid 또는 needs_key=yes 인 것은 대표님 허락 전에는 부르지 않는다. 키는 저장소에 쓰지 않고 GitHub 비밀값으로만 읽는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CSV = path.join(HERE, 'db', 'api_catalog.csv');
const DRY = process.argv.includes('--dry');
const FREE_LICENSES = /^(MIT|Apache-2\.0|MPL-2\.0|BSD-2-Clause|BSD-3-Clause|ISC|0BSD|Unlicense|CC0-1\.0)$/i;

const QUERIES = {
  npm: ['keywords:accessibility testing', 'keywords:a11y audit', 'keywords:lighthouse performance', 'keywords:visual-regression', 'keywords:web-vitals', 'keywords:html-validator', 'keywords:color-contrast'],
  github: ['topic:accessibility-testing stars:>300', 'topic:visual-regression-testing stars:>300', 'topic:web-performance stars:>1000', 'topic:ui-evaluation stars:>50', 'topic:design-lint stars:>200']
};

function parseCsv(txt) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.some(x => x !== ''));
  return { head, body: body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))) };
}
const esc = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };

const { head, body } = parseCsv(fs.readFileSync(CSV, 'utf8').replace(/^\uFEFF/, ''));
const byName = new Map(body.map(r => [r.name.toLowerCase(), r]));
const today = new Date().toISOString().slice(0, 10);
let added = 0, updated = 0;

async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: Object.assign({ 'user-agent': 'medit-claude-qa-scout', accept: 'application/json' }, headers) });
  if (!r.ok) throw new Error(r.status + ' ' + url);
  return r.json();
}
function upsert(item) {
  const k = item.name.toLowerCase(); const old = byName.get(k);
  if (old) { old.last_checked = today; if (item.popularity) old.popularity = item.popularity; if (item.license && !old.license) old.license = item.license; updated++; return; }
  const free = item.license && FREE_LICENSES.test(item.license);
  const row = Object.assign({ id: 'A' + String(body.length + 1).padStart(2, '0'), status: 'candidate', cost: free ? 'free' : 'check', needs_key: 'no', last_checked: today, notes: free ? '무료 라이선스 · Claude 검토 전에는 켜지 않음' : '라이선스 확인 필요' }, item);
  body.push(row); byName.set(k, row); added++;
}

for (const q of QUERIES.npm) {
  try {
    const j = await getJson('https://registry.npmjs.org/-/v1/search?size=8&text=' + encodeURIComponent(q));
    for (const o of j.objects || []) { const p = o.package; if (!p || !p.name) continue;
      upsert({ name: p.name, kind: 'npm', source: 'npm search: ' + q, url: (p.links && (p.links.repository || p.links.npm)) || '', license: p.license || '', popularity: o.downloads ? (o.downloads.weekly || '') + '/주' : (o.score ? 'score ' + o.score.final.toFixed(2) : '') }); }
  } catch (e) { console.log('npm 검색 실패', q, String(e.message).slice(0, 80)); }
}
const gh = process.env.GITHUB_TOKEN ? { authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {};
for (const q of QUERIES.github) {
  try {
    const j = await getJson('https://api.github.com/search/repositories?per_page=8&sort=stars&q=' + encodeURIComponent(q + ' pushed:>' + new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10)), gh);
    for (const r of j.items || []) upsert({ name: r.full_name, kind: 'github', source: 'github search: ' + q, url: r.html_url, license: (r.license && r.license.spdx_id) || '', popularity: '★' + r.stargazers_count });
  } catch (e) { console.log('GitHub 검색 실패', q, String(e.message).slice(0, 80)); }
}

const out = '\uFEFF' + head.join(',') + '\n' + body.map(r => head.map(h => esc(r[h])).join(',')).join('\n') + '\n';
if (DRY) console.log(`(시험) 새로 ${added}개, 갱신 ${updated}개`); else { fs.writeFileSync(CSV, out); console.log(`api_catalog.csv: 새로 ${added}개, 갱신 ${updated}개`); }
