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
  const um = combine({ uxScore: 100, axeRules: null, vitals: goodVitals, headers: goodHeaders, deep: fullDeep });
  assert.equal(um.parts.a11y, null, '검사 도구가 못 돌면 0점이 아니라 못 잼');
  assert.deepEqual(um.unmeasured, ['a11y']);
  assert.equal(um.total, 100, '나머지 75점 만점이면 100점으로 환산');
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
  assert.deepEqual(medianVitals([{ lcp: 3000, cls: 0.3, tbt: 900 }, { lcp: 1000, cls: 0.01, tbt: 100 }, { lcp: 2000, cls: 0.02, tbt: 300 }]), { lcp: 2000, cls: 0.02, tbt: 300, inp: null, pressed: [], domNodes: null, bigImgs: null, badAspect: null, oldFmt: null, lcpFind: null, lcpLazy: false });
});

import { inpFromEntries, focusRules, safeLabel } from '../lib/interact.mjs';
test('v3.2 성능: INP 를 재면 TBT 3 + INP 3', () => {
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, inp: 150 }).score, 20);
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, inp: 350 }).score, 18, '500ms 이하는 절반(1점)');
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, inp: 800 }).score, 17);
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 900, inp: 150 }).score, 17, 'TBT 는 3점짜리로');
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100 }).score, 20, 'INP 못 재면 TBT 6점(예전과 같음)');
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, inp: null }).score, 20);
});
test('INP 계산: 상호작용마다 가장 긴 것 중 최댓값', () => {
  assert.equal(inpFromEntries([]), null);
  assert.equal(inpFromEntries([{ interactionId: 0, duration: 900 }]), null, 'interactionId 없는 것은 셈하지 않음');
  assert.equal(inpFromEntries([{ interactionId: 1, duration: 40 }, { interactionId: 1, duration: 120 }, { interactionId: 2, duration: 80 }]), 120);
  const many = Array.from({ length: 60 }, (_, i) => ({ interactionId: i + 1, duration: i === 0 ? 999 : 50 }));
  assert.equal(inpFromEntries(many), 50, '50번마다 가장 큰 것 하나는 뺌');
});
test('Tab 초점 검사 → 감점 규칙', () => {
  const r = focusRules([{ none: false, key: 'a', name: '메뉴', obscured: true, by: 'fixed header', invisible: false }, { none: false, key: 'a', name: '메뉴', obscured: true, by: 'fixed header' }, { none: false, key: 'b', name: '검색', obscured: false, invisible: true }, { none: true }]);
  assert.equal(r.reached, 2);
  assert.deepEqual(r.rules.map(x => [x.id, x.nodes]), [['focus-not-obscured', 1], ['focus-visible', 1]]);
  assert.equal(focusRules([{ none: false, key: 'c', name: 'x', obscured: false, invisible: false }]).rules.length, 0);
  assert.equal(a11yScore(r.rules).score, 19);
});
test('누르면 안 되는 단추는 누르지 않음', () => {
  for (const t of ['보내기', '결제하기', '삭제', '로그인', 'Submit', 'Sign in', '저장', '동의합니다', '질문하기', '앱 만들기', 'Generate']) assert.equal(safeLabel(t), false, t);
  for (const t of ['전체메뉴', 'EN', '탭 목록 펼치기', '다음', 'FAQ 열기']) assert.equal(safeLabel(t), true, t);
});

import { newlyClipped, layoutRules, motionRules, authRules } from '../lib/interact.mjs';
test('v3.3 글자 간격: 넓힌 뒤 새로 잘린 것만', () => {
  assert.deepEqual(newlyClipped({ a: '원래 잘림' }, { a: '원래 잘림', b: '새로 잘림' }), ['새로 잘림']);
  assert.deepEqual(newlyClipped({}, {}), []);
});
test('v3.3 리플로·글자 간격 → 감점 규칙', () => {
  assert.equal(layoutRules({ pageScroll: false, bad: [] }, []).length, 0);
  assert.equal(layoutRules({ pageScroll: true, bad: [] }, []).length, 0, '넘친 원인이 예외(표·코드)뿐이면 감점 없음');
  const r = layoutRules({ pageScroll: true, bad: ['긴 주소'] }, ['카드 제목']);
  assert.deepEqual(r.map(x => x.id), ['reflow', 'text-spacing']);
  assert.equal(a11yScore(r).score, 19);
});

test('v3.4 움직임: 멈춤 단추가 없을 때만 감점', () => {
  assert.equal(motionRules(null).length, 0);
  assert.equal(motionRules({ hasPause: false, moving: [] }).length, 0);
  assert.equal(motionRules({ hasPause: true, moving: ['배너'] }).length, 0);
  const r = motionRules({ hasPause: false, moving: ['배너', '띠 글', 'video'] });
  assert.equal(r[0].id, 'pause-stop-hide'); assert.equal(r[0].nodes, 3); assert.equal(r[0].impact, 'serious');
});

test('v3.5 접근 가능한 인증: 붙여넣기 막힘·자동 채움 끔', () => {
  assert.equal(authRules([]).length, 0); assert.equal(authRules(null).length, 0);
  const r = authRules([{ name: '비밀번호', pasteBlocked: true, autocompleteOff: false }]);
  assert.equal(r[0].id, 'accessible-auth'); assert.match(r[0].names[0], /붙여넣기 막힘/);
});

test('LCP 그림이 loading="lazy" 면 성능 1점(web.dev lcp-lazy-loading)', () => {
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, lcpLazy: true }).score, 19);
  assert.ok(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, lcpLazy: true }).lost.some(x => /lazy/.test(x.msg)));
  assert.equal(perfScore({ lcp: 2000, cls: 0.05, tbt: 100, lcpLazy: false }).score, 20);
  // 다섯 번 중 셋이 lazy 면 그렇다고 봄, 하나면 아님, LCP 요소를 못 잡으면 아님
  const v = lazy => ({ lcp: 1000, cls: 0, tbt: 0, lcpEl: { tag: 'IMG', lazy } });
  assert.equal(medianVitals([v(true), v(true), v(true), v(false), v(false)]).lcpLazy, true);
  assert.equal(medianVitals([v(true), v(false), v(false), v(false), v(false)]).lcpLazy, false);
  assert.equal(medianVitals([{ lcp: 1000 }, { lcp: 1200 }]).lcpLazy, false);
});

test('perfScore: 쪽 요소가 1,400개를 넘으면 1점(Lighthouse dom-size)', () => {
  const base = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  assert.equal(perfScore(base).score, 20);
  const big = perfScore({ ...base, domNodes: 2500 });
  assert.equal(big.score, 19);
  assert.match(big.lost[0].msg, /2500개/);
  assert.equal(perfScore({ ...base, domNodes: 1400 }).score, 20);
  assert.equal(medianVitals([{ domNodes: 900 }, { domNodes: 2000 }, { domNodes: 2100 }]).domNodes, 2000);
});

test('perfScore: 보이는 크기보다 큰 그림이 있으면 1점(Lighthouse uses-responsive-images)', () => {
  const base = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const r = perfScore({ ...base, bigImgs: [{ src: 'hero.jpg', nat: '3000x2000', shown: '390x260', kb: 410 }] });
  assert.equal(r.score, 19);
  assert.match(r.lost[0].msg, /hero\.jpg\(3000x2000→390x260, 410KB/);
  assert.equal(perfScore({ ...base, bigImgs: [] }).score, 20);
  assert.deepEqual(medianVitals([{}, { bigImgs: [{ src: 'a' }] }]).bigImgs, [{ src: 'a' }]);
});

test('perfScore: WebP 로 8KiB 넘게 줄어드는 그림이 있으면 1점(Lighthouse modern-image-formats)', () => {
  const base = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const r = perfScore({ ...base, oldFmt: [{ src: 'a.png', kb: 120 }, { src: 'b.jpg', kb: 30 }] });
  assert.equal(r.score, 19);
  assert.match(r.lost[0].msg, /2개\(모두 150KB\): a\.png −120KB/);
  assert.equal(perfScore({ ...base, oldFmt: [] }).score, 20);
});

test('LCP 그림 발견: fetchpriority 없거나 처음 HTML 에 없으면 1점(lazy 와 합쳐 1점까지)', async () => {
  const { lcpInHtml } = await import('../score_v3.mjs');
  const base = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const img = (high, inHtml) => ({ lcpEl: { tag: 'IMG', lazy: false, high, inHtml } });
  const m = medianVitals([img(false, true), img(false, false), img(true, false)]);
  assert.deepEqual(m.lcpFind, ['fetchpriority="high" 가 없어요', '처음 받은 HTML 에 그림 주소가 없어요(스크립트가 나중에 넣음) — <img> 나 preload 로']);
  assert.equal(perfScore({ ...base, lcpFind: m.lcpFind }).score, 19);
  assert.equal(perfScore({ ...base, lcpLazy: true, lcpFind: m.lcpFind }).score, 19);
  assert.deepEqual(medianVitals([img(true, true)]).lcpFind, []);
  assert.equal(medianVitals([{ lcpEl: { tag: 'H1' } }]).lcpFind, null);
  assert.equal(lcpInHtml('https://a.b/img/hero.webp', '<img src="img/hero.webp">', 'https://a.b/'), true);
  assert.equal(lcpInHtml('https://a.b/img/hero.webp', '<div id=app></div>'), false);
  assert.equal(lcpInHtml('', 'x'), null);
  // 스크립트 안에만 있으면 발견 못 함
  assert.equal(lcpInHtml('https://a.b/hero.webp', '<div id=app></div><script>i.src="/hero.webp"</script>'), false);
  assert.equal(lcpInHtml('https://a.b/hero.webp', '<link rel="preload" as="image" href="/hero.webp">', 'https://a.b/'), true);
  assert.equal(lcpInHtml('https://a.b/s/hero.webp', '<img srcset="/s/hero-1.webp 1x, /s/hero.webp 2x">', 'https://a.b/'), true);
  // 다섯 번 중 한 번만 그림이면 감점하지 않음
  assert.deepEqual(medianVitals([img(false, true), { lcpEl: { tag: 'H1' } }, { lcpEl: { tag: 'H1' } }, { lcpEl: { tag: 'H1' } }, { lcpEl: { tag: 'H1' } }]).lcpFind, []);
});

test('뒤로 가기 캐시: 쪽이 고칠 수 있는 까닭만 세고 1점(Lighthouse bf-cache)', async () => {
  const { bfReasons } = await import('../score_v3.mjs');
  const ev = { notRestoredExplanations: [{ type: 'PageSupportNeeded', reason: 'UnloadHandlerExistsInMainFrame' }, { type: 'Circumstantial', reason: 'BackForwardCacheDisabled' }, { type: 'SupportPending', reason: 'WebSocket' }] };
  assert.deepEqual(bfReasons(ev), ['UnloadHandlerExistsInMainFrame']);
  assert.deepEqual(bfReasons(null), []);
  const base = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const r = perfScore({ ...base, bfBlock: ['UnloadHandlerExistsInMainFrame'] });
  assert.equal(r.score, 19); assert.match(r.lost[0].msg, /UnloadHandlerExistsInMainFrame/);
  assert.equal(perfScore({ ...base, bfBlock: [] }).score, 20);
});

test('없앨 예정인 기능: 종류만 겹치지 않게, 유지보수 1점(Lighthouse deprecations)', async () => {
  const { depTypes, combine } = await import('../score_v3.mjs');
  const mk = (type, url) => ({ code: 'DeprecationIssue', details: { deprecationIssueDetails: { type, sourceCodeLocation: { url } } } });
  const issues = [mk('XMLHttpRequestSynchronousInNonWorkerOutsideBeforeUnload', 'https://a.test/x.js'), mk('XMLHttpRequestSynchronousInNonWorkerOutsideBeforeUnload', 'https://a.test/y.js'), mk('Foo', 'chrome-extension://z/a.js'), { code: 'GenericIssue', details: {} }];
  assert.deepEqual(depTypes(issues), ['XMLHttpRequestSynchronousInNonWorkerOutsideBeforeUnload']);
  assert.deepEqual(depTypes(null), []);
  assert.deepEqual(depTypes([mk('A', 'https://a.test/1.js'), mk('B', 'https://a.test/2.js'), mk('A', '')]), ['A', 'B']);
  const deep = { parts: { security: 40, network: 30, storage: 15, maintenance: 15 }, lost: [] };
  const base = { uxScore: 100, axeRules: [], headers: {}, deep };
  const ok = combine({ ...base, vitals: { lcp: 1000, cls: 0, tbt: 0, inp: 100 } });
  const bad = combine({ ...base, vitals: { lcp: 1000, cls: 0, tbt: 0, inp: 100, dep: ['XMLHttpRequestSynchronousInNonWorkerOutsideBeforeUnload'] } });
  assert.equal(ok.parts.maintenance - bad.parts.maintenance, 1);
  assert.ok(bad.lost.some(x => x.area === 'maintenance' && /XMLHttpRequest/.test(x.msg)));
  const un = combine({ ...base, vitals: { lcp: 1000, cls: 0, tbt: 0, inp: 100, depUnmeasured: true } });
  assert.ok(un.lost.some(x => x.p === 0 && /못 잼/.test(x.msg))); assert.equal(un.parts.maintenance, ok.parts.maintenance);
  // 유지보수가 1점보다 적게 남았으면 깎은 만큼만 적는다
  const low = combine({ ...base, deep: { ...deep, parts: { ...deep.parts, maintenance: 1.2 } }, vitals: { lcp: 1000, cls: 0, tbt: 0, inp: 100, dep: ['A'] } });
  assert.equal(low.parts.maintenance, 0);
  assert.equal(low.lost.find(x => x.area === 'maintenance' && /없앨 예정/.test(x.msg)).p, 0.4);
});

test('원래 비율과 다르게 늘어난 그림: 화면 쓰임새 1점(Lighthouse image-aspect-ratio)', async () => {
  const { combine, medianVitals } = await import('../score_v3.mjs');
  const deep = { parts: { security: 40, network: 30, storage: 15, maintenance: 15 }, lost: [] };
  const base = { uxScore: 100, axeRules: [], headers: {}, deep };
  const v = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const ok = combine({ ...base, vitals: v });
  const bad = combine({ ...base, vitals: { ...v, badAspect: [{ src: 'a.png', nat: '200x100', shown: '200x200' }] } });
  assert.equal(ok.parts.ux - bad.parts.ux, 1);
  assert.ok(bad.lost.some(x => x.area === 'ux' && /a\.png\(200x100→200x200\)/.test(x.msg)));
  assert.equal(combine({ ...base, vitals: { ...v, badAspect: [] } }).parts.ux, ok.parts.ux);
  // 잰 회차의 절반 넘게 찾아야 감점, 빈 목록이 먼저 와도 뒤의 결과를 씀, 못 잰 회차는 분모에서 뺌
  assert.deepEqual(medianVitals([{ ...v, badAspect: [] }, { ...v, badAspect: [{ src: 'b' }] }, { ...v, badAspect: [{ src: 'c' }] }]).badAspect, [{ src: 'b' }]);
  assert.deepEqual(medianVitals([{ ...v, badAspect: [] }, { ...v, badAspect: [] }, { ...v, badAspect: [{ src: 'c' }] }]).badAspect, []);
  assert.deepEqual(medianVitals([{ ...v }, { ...v, badAspect: [{ src: 'b' }] }]).badAspect, [{ src: 'b' }]);
  assert.equal(medianVitals([{ ...v }, { ...v }]).badAspect, null);
  const un = combine({ ...base, vitals: { ...v, badAspect: null } });
  assert.ok(un.lost.some(x => x.area === 'ux' && x.p === 0 && /못 잼/.test(x.msg))); assert.equal(un.parts.ux, ok.parts.ux);
});

test('그림 목록 합치기: 빈 목록이 먼저 와도 절반 넘게 찾은 결과를 씀(큰 그림·WebP·비율 같은 셈)', async () => {
  const { medianVitals, majorityList } = await import('../score_v3.mjs');
  const v = { lcp: 1000, cls: 0, tbt: 0 };
  const r = medianVitals([{ ...v, bigImgs: [], oldFmt: [] }, { ...v, bigImgs: [{ src: 'a' }], oldFmt: [{ src: 'b' }] }, { ...v, bigImgs: [{ src: 'c' }], oldFmt: [] }]);
  assert.deepEqual(r.bigImgs, [{ src: 'a' }]); assert.deepEqual(r.oldFmt, []);
  assert.equal(majorityList([{}, null], 'bigImgs'), null);
});

test('붙여넣기를 막은 입력칸: 화면 쓰임새 1점(Lighthouse paste-preventing-inputs)', async () => {
  const { combine } = await import('../score_v3.mjs');
  const deep = { parts: { security: 40, network: 30, storage: 15, maintenance: 15 }, lost: [] };
  const base = { uxScore: 100, axeRules: [], headers: {}, deep };
  const v = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const ok = combine({ ...base, vitals: { ...v, pasteBlocked: [] } });
  const bad = combine({ ...base, vitals: { ...v, pasteBlocked: ['이메일'] } });
  assert.equal(ok.parts.ux - bad.parts.ux, 1); assert.ok(bad.lost.some(x => /붙여넣기를 막은 입력칸 1개: 이메일/.test(x.msg)));
  const un = combine({ ...base, vitals: { ...v, pasteUnmeasured: true } });
  assert.equal(un.parts.ux, ok.parts.ux); assert.ok(un.lost.some(x => x.p === 0 && /붙여넣기 검사를 못 돌림/.test(x.msg)));
});

test('열자마자 권한 묻기: 화면 쓰임새 1점(Lighthouse geolocation/notification-on-start)', async () => {
  const { combine } = await import('../score_v3.mjs');
  const deep = { parts: { security: 40, network: 30, storage: 15, maintenance: 15 }, lost: [] };
  const base = { uxScore: 100, axeRules: [], headers: {}, deep };
  const v = { lcp: 1000, cls: 0, tbt: 0, inp: 100 };
  const ok = combine({ ...base, vitals: { ...v, permOnLoad: [] } });
  const bad = combine({ ...base, vitals: { ...v, permOnLoad: ['위치', '알림'] } });
  assert.equal(ok.parts.ux - bad.parts.ux, 1); assert.ok(bad.lost.some(x => /위치·알림 권한을 물음/.test(x.msg)));
  const un = combine({ ...base, vitals: { ...v, permUnmeasured: true } });
  assert.equal(un.parts.ux, ok.parts.ux); assert.ok(un.lost.some(x => x.p === 0 && /권한 요청 검사를 못 돌림/.test(x.msg)));
});

test('권한 기록 고르기: 장치가 안 깔리면 못 잼', async () => {
  const { permFrom } = await import('../score_v3.mjs');
  assert.deepEqual(permFrom(['__ok', '위치', '위치', '__ok']), ['위치']);
  assert.deepEqual(permFrom(['__ok']), []);
  assert.equal(permFrom([]), null); assert.equal(permFrom(['__ok', '__fail']), null);
});
