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
  assert.deepEqual(rules(r), ['dead_hash','dup_label','form_no_consent','img_noalt','small_font','small_tap','unnamed'].sort());
});
test('code_scan: 동작이 있는 링크·alt=""·aria-label 있는 단추는 안 짚는다', () => {
  const r = scanText('bad.html', fx('bad.html'));
  assert.equal(r.filter(x => x.rule === 'dead_hash').length, 1);
  assert.equal(r.filter(x => x.rule === 'img_noalt').length, 1);
  assert.equal(r.filter(x => x.rule === 'unnamed').length, 1);
  assert.equal(r.filter(x => x.rule === 'dup_label').length, 1);
});
test('code_scan(화면 읽기): 이름 없는 입력칸·역할 없는 onclick·lang·제목 건너뜀·애매한 링크·숨김 안 초점을 짚는다', () => {
  const r = scanText('bad_a11y.html', fx('bad_a11y.html'));
  assert.deepEqual(rules(r), ['aria_hidden_focusable','click_no_role','heading_skip','html_no_lang','input_no_label','tabindex_positive','vague_link']);
  assert.equal(r.filter(x => x.rule === 'input_no_label').length, 1, '이름 있는 입력칸 3종(for·감싼 label·aria-label)은 통과');
  assert.equal(r.filter(x => x.rule === 'click_no_role').length, 1, 'role+tabindex 있는 div 는 통과');
  assert.equal(r.filter(x => x.rule === 'vague_link').length, 1, 'aria-label 로 대상을 적은 링크는 통과');
});
test('code_scan: 모든 규칙에 native(안드로이드·iOS 대응) 또는 why 가 적혀 있다', () => {
  for (const [k, v] of Object.entries(RULES)) { assert.ok(v.why && v.fix, k); }
  for (const k of ['input_no_label','click_no_role','html_no_lang','tabindex_positive','heading_skip','vague_link','aria_hidden_focusable']) assert.ok(RULES[k].native, k + ' native');
});
test('applyFixes: html_no_lang 은 한국어 문서에 ko 를 붙인다', () => {
  const [out, n] = applyFixes(fx('bad_a11y.html'), ['html_no_lang']);
  assert.equal(n, 1); assert.ok(/<html lang="ko">/.test(out));
});
test('code_scan: 1MB 짜리 파일도 2초 안에 끝난다(정규식 멈춤 방지)', () => {
  const big = '<!doctype html><html lang="ko"><body>' + 'if(a){b=1}else{c=2} var x="{ y }"; '.repeat(30000) + '<button class="btn-x" aria-label="x">x</button></body></html>';
  const t = Date.now(); scanText('big.html', big);
  assert.ok(Date.now() - t < 2000, `${Date.now() - t}ms`);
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

test('code_scan: 주석·스크립트 안의 <html>·<h4>·JS 로 채우는 단추는 지적하지 않고, --apply 도 문서 태그만 고친다', () => {
  const doc = `<!DOCTYPE html>\n<html lang="ko"><head></head><body>\n<h2>가</h2>\n<button id="go" type="button"></button>\n<script>\n// 지금 <html data-x> 에 둡니다\nvar s='<h4>시트</h4>'; document.getElementById("go").textContent="확인";\n</script></body></html>`;
  const rules = scanText('d.html', doc).map(f => f.rule);
  assert.ok(!rules.includes('html_no_lang'), rules.join());
  assert.ok(!rules.includes('heading_skip'), rules.join());
  assert.ok(!rules.includes('unnamed'), rules.join());
  const nolang = doc.replace('<html lang="ko">', '<html>');
  const [out, n] = applyFixes(nolang, ['html_no_lang']);
  assert.equal(n, 1);
  assert.ok(out.includes('<html data-x>'), '스크립트 안의 문장은 그대로여야 함');
  assert.ok(/^<!DOCTYPE html>\n<html lang="ko">/.test(out));
});

test('input_no_label: React 의 htmlFor 로 이어진 입력칸은 지적하지 않는다(오탐 방지)', () => {
  const jsx = '<html lang="ko"><body><label htmlFor="a">이름</label>\n<input id="a" type="text" />\n<input id="b" type="text" /></body></html>';
  const r = scanText('x.html', jsx).filter(x => x.rule === 'input_no_label');
  assert.equal(r.length, 1, 'htmlFor 가 있는 a 는 통과, 없는 b 만 지적');
  assert.match(r[0].snippet || r[0].text || JSON.stringify(r[0]), /id="b"/);
});
