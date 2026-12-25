// QA-tool 자체 시험: node --test claude-qa/test   (또는 npm test)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scanText, applyFixes, RULES } from '../code_scan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const fx = n => fs.readFileSync(path.join(HERE, 'fixtures', n), 'utf8');
const rules = xs => [...new Set(xs.map(x => x.rule))].sort();

test('code_scan: 나쁜 예에서 7가지를 모두 짚는다', () => {
  const r = scanText('bad.html', fx('bad.html'));
  assert.deepEqual(rules(r), Object.keys(RULES).sort());
});
test('code_scan: 동작이 있는 링크·alt=""·aria-label 있는 단추는 안 짚는다', () => {
  const r = scanText('bad.html', fx('bad.html'));
  assert.equal(r.filter(x => x.rule === 'dead_hash').length, 1);
  assert.equal(r.filter(x => x.rule === 'img_noalt').length, 1);
  assert.equal(r.filter(x => x.rule === 'unnamed').length, 1);
  assert.equal(r.filter(x => x.rule === 'dup_label').length, 1);
});
test('code_scan: 좋은 예는 지적 0건', () => {
  assert.deepEqual(scanText('good.html', fx('good.html')), []);
});
test('code_scan: 줄 번호가 맞다', () => {
  const r = scanText('bad.html', fx('bad.html'));
  assert.equal(r.find(x => x.rule === 'dead_hash').line, 6);
  assert.equal(r.find(x => x.rule === 'small_font').line, 3);
});
test('applyFixes: 안전한 규칙만 고치고 동작 있는 링크는 건드리지 않는다', () => {
  const [out, n] = applyFixes(fx('bad.html'), ['dead_hash', 'small_font']);
  assert.equal(n, 2);
  assert.ok(!/<a href="#">/.test(out));
  assert.ok(/onclick="go\(\)"/.test(out) && /href="#" onclick/.test(out));
  assert.ok(/font-size:12px/.test(out));
});
test('CLI: --apply 는 규칙을 이름으로 줘야 하고 ask 규칙은 거부한다', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-'));
  fs.writeFileSync(path.join(tmp, 'a.html'), fx('bad.html'));
  const bin = path.join(ROOT, 'claude-qa/code_scan.mjs');
  assert.equal(spawnSync('node', [bin, tmp, '--apply']).status, 2);
  assert.equal(spawnSync('node', [bin, tmp, '--apply', '--rules', 'img_noalt']).status, 2);
  assert.equal(spawnSync('node', [bin, tmp, '--apply', '--rules', 'dead_hash,small_font']).status, 0);
  const after = fs.readFileSync(path.join(tmp, 'a.html'), 'utf8');
  assert.ok(!/<a href="#">/.test(after));
});
test('CLI: 지적이 있으면 종료코드 1, 없으면 0', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-'));
  const bin = path.join(ROOT, 'claude-qa/code_scan.mjs');
  fs.writeFileSync(path.join(tmp, 'a.html'), fx('good.html'));
  assert.equal(spawnSync('node', [bin, tmp]).status, 0);
  fs.writeFileSync(path.join(tmp, 'a.html'), fx('bad.html'));
  assert.equal(spawnSync('node', [bin, tmp]).status, 1);
});
test('점검기 스크립트 문법 검사', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'claude-qa')).filter(x => x.endsWith('.mjs')))
    execFileSync('node', ['--check', path.join(ROOT, 'claude-qa', f)]);
});
test('DB csv: 모든 줄의 칸 수가 머리말과 같다', () => {
  const dir = path.join(ROOT, 'claude-qa/db');
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.csv'))) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, '');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < txt.length; i++) { const c = txt[i];
      if (q) { if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const body = rows.filter(r => r.some(x => x !== ''));
    for (const [i, r] of body.entries()) assert.equal(r.length, body[0].length, `${f} ${i + 1}번째 줄 칸 수`);
  }
});
