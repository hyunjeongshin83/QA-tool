import test from 'node:test';
import assert from 'node:assert/strict';
import { CAP, combine, perfScore, headerScore, a11yScore } from '../score_v3.mjs';

const fullDeep = { parts: { security: 40, network: 30, storage: 15, maintenance: 15 }, lost: [] };
const goodHeaders = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=()', 'cross-origin-opener-policy': 'same-origin' };
const goodVitals = { lcp: 1800, cls: 0.02, tbt: 120 };

test('배점 합은 100', () => assert.equal(Object.values(CAP).reduce((a, b) => a + b, 0), 100));

test('모두 좋으면 100점', () => {
  assert.equal(combine({ uxScore: 100, axeRules: [], vitals: goodVitals, headers: goodHeaders, deep: fullDeep }).total, 100);
});

test('Core Web Vitals 좋음 경계(LCP 2.5초·CLS 0.1·TBT 200ms)는 만점', () => {
  assert.equal(perfScore({ lcp: 2500, cls: 0.1, tbt: 200 }).score, 20);
  assert.equal(perfScore({ lcp: 3000, cls: 0.1, tbt: 200 }).score, 16); // 1.6배 안 → 절반
  assert.equal(perfScore({ lcp: 5000, cls: 0.3, tbt: 900 }).score, 0);
});

test('못 잰 성능은 감점(만점으로 치지 않음)', () => assert.equal(perfScore({}).score, 0));

test('헤더는 frame-ancestors 로도 틀 막기를 인정', () => {
  assert.equal(headerScore({ ...goodHeaders, 'x-frame-options': '', 'content-security-policy': "frame-ancestors 'none'" }).score, 6);
  assert.equal(headerScore({}).score, 0);
});

test('접근성은 규칙 하나당 한 번만, 무게대로', () => {
  const r = a11yScore([{ id: 'color-contrast', impact: 'serious', nodes: 9 }, { id: 'target-size', impact: 'serious', nodes: 1 }]);
  assert.equal(r.score, 19);
});

test('접근성 검사를 못 돌리면 접근성 0점', () => {
  assert.equal(combine({ uxScore: 100, axeRules: null, vitals: goodVitals, headers: goodHeaders, deep: fullDeep }).parts.a11y, 0);
});

test('막지 않는 헤더 값은 점수를 주지 않음(frame-ancestors *, COOP unsafe-none, 빈 Permissions-Policy)', () => {
  const r = headerScore({ 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; frame-ancestors *", 'cross-origin-opener-policy': 'unsafe-none', 'permissions-policy': 'camera=*' });
  assert.equal(r.score, 2);
  assert.equal(r.lost.length, 3);
  assert.equal(headerScore({ ...goodHeaders, 'x-frame-options': '', 'content-security-policy': "frame-ancestors 'self' https://example.org" }).score, 6);
});

import { median, medianVitals } from '../score_v3.mjs';
test('성능은 세 번 잰 가운데 값', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([5, null, 1]), 1); // 짝수 개면 아래쪽 가운데
  assert.deepEqual(medianVitals([{ lcp: 3000, cls: 0.3, tbt: 900 }, { lcp: 1000, cls: 0.01, tbt: 100 }, { lcp: 2000, cls: 0.02, tbt: 300 }]), { lcp: 2000, cls: 0.02, tbt: 300 });
});
