import test from 'node:test';
import assert from 'node:assert/strict';
import { pinned, metaContents, referrerMetaValue, metaContent, httpEquivContent, referrerVerdict, hstsVerdict, mixedFindings, cookieFindings, scriptCookieWrites, cspQuality, getFormFindings, fontDisplayFindings, corpBlocked, inlineHandlerFindings, preconnectFindings, persistFindings, metaCspOrderFindings, sandboxEscapeFindings, uncompressedAssets } from '../lib/deep_rules.mjs';

test('리퍼러: 값 읽기와 판정', () => {
  assert.equal(metaContent('<head><meta name="referrer" content="unsafe-url"></head>', 'referrer'), 'unsafe-url');
  assert.equal(metaContent('<head></head><body><pre>&lt;meta name="referrer"&gt;</pre></body>', 'referrer'), null);
  assert.equal(referrerVerdict(null), null);
  assert.equal(referrerVerdict('strict-origin-when-cross-origin').lose, 0);
  assert.equal(referrerVerdict('unsafe-url').lose, 3);
  assert.equal(referrerVerdict('no-referrer-when-downgrade').lose, 2);
  assert.equal(referrerVerdict('no-referrer, unsafe-url').lose, 3, '마지막 값을 씀');
  assert.equal(referrerVerdict('unsafe-url, strict-origin').lose, 0);
  assert.equal(referrerVerdict('nonsense').lose, 1);
});

test('HSTS: 기간', () => {
  assert.equal(hstsVerdict(''), null);
  assert.equal(hstsVerdict('max-age=31556952').lose, 0);
  assert.equal(hstsVerdict('max-age=86400; includeSubDomains').lose, 2);
  assert.equal(hstsVerdict('max-age=0').lose, 3);
  assert.equal(hstsVerdict('includeSubDomains').lose, 3);
  assert.equal(hstsVerdict('max-age=63072000; includeSubDomains; preload').pre, true);
});

test('혼합 콘텐츠: 막힘·바뀜·양식·upgrade-insecure-requests', () => {
  const base = 'https://a.example/x/';
  const html = '<script src="http://cdn.x/a.js"></script><img src="http://p.x/a.png"><img srcset="http://p.x/b.png 2x"><img src="http://93.184.215.14/c.png"><form action="http://f.x/send"></form><img src="/ok.png"><script>fetch("http://api.x/q")</script>';
  const r = mixedFindings(html, base);
  assert.deepEqual(r.block.sort(), ['fetch', 'img', 'script', 'srcset']);
  assert.deepEqual(r.up, ['img']);
  assert.deepEqual(r.forms, ['form']);
  assert.equal(r.upgrade, false);
  assert.equal(mixedFindings(html, base, "default-src 'self'; upgrade-insecure-requests").upgrade, true);
  assert.deepEqual(mixedFindings('<img src="https://p.x/a.png">', base).up, []);
  assert.deepEqual(mixedFindings('<script>fetch("http://localhost:8800/x")</script>', base).block, []);
});

test('쿠키 규칙', () => {
  assert.deepEqual(cookieFindings(['a=1; Secure; SameSite=Lax']), []);
  assert.equal(cookieFindings(['a=1; SameSite=None'])[0].lose, 2);
  assert.match(cookieFindings(['a=1'])[0].msg, /Secure·SameSite/);
  assert.ok(cookieFindings(['session_id=1; Secure; SameSite=Lax']).some(x => /HttpOnly/.test(x.msg)));
  assert.equal(cookieFindings(['session_id=1; Secure; SameSite=Lax; HttpOnly']).length, 0);
  assert.ok(cookieFindings(['__Host-x=1; Secure; SameSite=Lax; Path=/; Domain=a.example']).some(x => /__Host-/.test(x.msg)));
  assert.equal(cookieFindings(['__Host-x=1; Secure; SameSite=Lax; Path=/']).length, 0);
  assert.equal(scriptCookieWrites('document.cookie = "a=1; path=/";'), 1);
  assert.equal(scriptCookieWrites('document.cookie = "a=1; Secure; SameSite=Lax";'), 0);
});

test('http-equiv 값 읽기', () => {
  assert.equal(httpEquivContent(`<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; upgrade-insecure-requests"></head>`, 'content-security-policy'), "default-src 'self'; upgrade-insecure-requests");
});

test('리퍼러 meta 여러 개: 알아듣는 마지막 값', () => {
  const a = '<head><meta name="referrer" content="strict-origin"><meta name="referrer" content="unsafe-url"></head>';
  const b = '<head><meta name="referrer" content="unsafe-url"><meta name="referrer" content="strict-origin"></head>';
  assert.equal(metaContents(a, 'referrer').length, 2);
  assert.equal(referrerVerdict(referrerMetaValue(a)).lose, 3);
  assert.equal(referrerVerdict(referrerMetaValue(b)).lose, 0);
  assert.equal(referrerVerdict(referrerMetaValue('<head><meta name="referrer" content="unsafe-url"><meta name="referrer" content="zzz"></head>')).lose, 3, '모르는 값은 무시');
  assert.equal(referrerMetaValue('<head></head>'), null);
});

test('혼합 콘텐츠: 스크립트·스타일 파일 속', () => {
  const js = mixedFindings('fetch("http://api.x/q"); const t = \'<script src="http://x/a.js">\';', 'https://a.example/app.js', '', 'js');
  assert.deepEqual(js.block, ['fetch'], 'JS 파일에서는 fetch 류만, 문자열 속 태그는 세지 않음');
  const css = mixedFindings('@font-face{src:url(http://f.x/a.woff2)} .h{background:url("http://p.x/b.png")} .o{background:url(/ok.png)}', 'https://a.example/s.css', '', 'css');
  assert.deepEqual(css.block, ['font']);
  assert.deepEqual(css.up, ['css-image']);
});

test('밖 파일 판 고정', () => {
  assert.equal(pinned('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css'), true, 'GitHub 태그 @v1.3.9');
  assert.equal(pinned('https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js'), true);
  assert.equal(pinned('https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js'), true);
  assert.equal(pinned('https://cdn.jsdelivr.net/npm/react@latest/umd/react.js'), false);
  assert.equal(pinned('https://unpkg.com/react/umd/react.production.min.js'), false);
  assert.equal(pinned('https://cdn.jsdelivr.net/gh/user/repo/dist/a.js'), false);
});

test('CSP 품질: 스크립트를 실제로 막는지', () => {
  assert.deepEqual(cspQuality(['', '']), []);
  const loose = cspQuality("default-src 'self'; script-src 'self' 'unsafe-inline'").map(x => x.msg);
  assert.ok(loose.some(m => m.includes('unsafe-inline'))); assert.ok(loose.some(m => m.includes('object-src'))); assert.ok(loose.some(m => m.includes('base-uri')));
  assert.deepEqual(cspQuality("script-src 'sha256-abc' 'unsafe-inline' 'strict-dynamic'; object-src 'none'; base-uri 'none'"), []);
  assert.equal(cspQuality("default-src 'none'; script-src 'self'; base-uri 'self'").length, 0);
  assert.ok(cspQuality("img-src *").some(x => x.msg.includes('script-src')));
  // 헤더와 meta 둘 다 있으면 하나라도 막으면 막힘
  assert.equal(cspQuality(["script-src 'self' 'unsafe-inline'", "script-src 'self'; object-src 'none'; base-uri 'self'"]).length, 0);
  assert.equal(cspQuality(["script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none', script-src 'none'"]).length, 0);
  assert.ok(cspQuality("script-src 'self' 'unsafe-eval'; object-src 'none'; base-uri 'self'").some(x => x.msg.includes('unsafe-eval')));
});

test('GET 양식에 민감한 칸(CWE-598)', () => {
  assert.deepEqual(getFormFindings('<form action="/login"><input type="password" name="pw"><input name="email"></form>'), [{ action: '/login', fields: ['pw', 'email'] }]);
  assert.deepEqual(getFormFindings('<form method="post" action="/login"><input type="password" name="pw"></form>'), []);
  assert.deepEqual(getFormFindings('<form><input type="password" name="pw"></form>'), [], 'action 없는 양식은 JS 처리로 봄');
  assert.deepEqual(getFormFindings('<form action="/search"><input name="q"></form>'), [], '검색어는 민감하지 않음');
  assert.deepEqual(getFormFindings('<form action="/s" method="GET"><input type="tel" name="p"></form>').length, 1);
  assert.deepEqual(getFormFindings('<form action="/s"><input type="email"></form>'), [], '이름 없는 칸은 안 보내짐');
  assert.equal(getFormFindings('<form action="/login" data-method="post"><input type="password" name="pw"></form>').length, 1, 'data-method 는 method 가 아님');
  assert.deepEqual(getFormFindings('<form action="/x"><input type="password" data-name="pw"></form>'), [], 'data-name 은 name 이 아님');
  assert.deepEqual(getFormFindings('<form action="/x"><input type="password" name="pw" disabled></form>'), [], 'disabled 칸은 안 보내짐');
  assert.deepEqual(getFormFindings('<form action="/x"><fieldset disabled><input type="email" name="e"></fieldset></form>'), [], 'disabled fieldset 안도');
  assert.deepEqual(getFormFindings('<script>"<form action=/x><input type=password name=a></form>"</script>'), [], '스크립트 속 글자는 양식이 아님');
});

test('글꼴 표시: display=swap·font-display', () => {
  assert.deepEqual(fontDisplayFindings('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR&amp;display=swap">'), { googleNoDisplay: 0, facesNoDisplay: 0 });
  assert.deepEqual(fontDisplayFindings('<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR" rel="stylesheet">'), { googleNoDisplay: 1, facesNoDisplay: 0 });
  assert.deepEqual(fontDisplayFindings('<style>@font-face{font-family:A;src:url(a.woff2)}</style>', ['@font-face{font-family:B;src:url(b.woff2);font-display:swap}']), { googleNoDisplay: 0, facesNoDisplay: 1 });
  assert.deepEqual(fontDisplayFindings('<style>/* @font-face{font-family:A;src:url(a.woff2)} */</style>'), { googleNoDisplay: 0, facesNoDisplay: 0 }, '주석 속 @font-face 는 안 셈');
  assert.deepEqual(fontDisplayFindings('', ['@font-face{font-family:A;/* font-display:swap; */src:url(a.woff2)}']), { googleNoDisplay: 0, facesNoDisplay: 1 }, '주석 속 font-display 는 없는 것');
  assert.deepEqual(fontDisplayFindings('<style>@import url("https://fonts.googleapis.com/css2?family=Roboto");</style>'), { googleNoDisplay: 1, facesNoDisplay: 0 }, 'CSS @import 도 봄');
  assert.deepEqual(fontDisplayFindings('', ["@import 'https://fonts.googleapis.com/css2?family=Roboto&display=swap';"]), { googleNoDisplay: 0, facesNoDisplay: 0 });
  assert.deepEqual(fontDisplayFindings('<!-- <link href="https://fonts.googleapis.com/css2?family=X"> -->'), { googleNoDisplay: 0, facesNoDisplay: 0 }, '주석은 셈 안 함');
});

test('다른 출처 파일 CORP 막힘', () => {
  const pg = 'https://user.github.io/site/';
  assert.equal(corpBlocked('cross-origin', pg, 'https://cdn.example.net/a.css'), false);
  assert.equal(corpBlocked('', pg, 'https://cdn.example.net/a.css'), false);
  assert.equal(corpBlocked('same-origin', pg, 'https://cdn.example.net/a.css'), true);
  assert.equal(corpBlocked('same-origin', pg, 'https://user.github.io/site/a.css'), false);
  assert.equal(corpBlocked('same-site', 'https://www.medit.co.kr/', 'https://cdn.medit.co.kr/a.js'), false, '같은 사이트');
  assert.equal(corpBlocked('same-site', 'https://www.medit.co.kr/', 'https://cdn.other.co.kr/a.js'), true);
  assert.equal(corpBlocked('same-site', 'https://alice.github.io/', 'https://bob.github.io/a.js'), true, 'github.io 는 나눠 쓰는 호스팅');
  assert.equal(corpBlocked('same-site', 'https://alice.github.io/x/', 'https://alice.github.io/a.js'), false);
  assert.equal(corpBlocked(' Same-Origin ', pg, 'https://cdn.example.net/a.css'), true, '대소문자·공백');
});

test('누르기 동작 속성이 정책에 막힘', () => {
  const h = '<button onclick="go()">가</button><div onClick="{{ x }}" onKeyDown="{{ y }}"></div>';
  assert.deepEqual(inlineHandlerFindings(h, ["script-src 'self' 'sha256-abc=' 'strict-dynamic' 'unsafe-inline'"]), { handlers: 3, blocked: true }, '해시+strict-dynamic 이면 unsafe-inline 무시');
  assert.equal(inlineHandlerFindings(h, ["script-src 'self' 'unsafe-inline'"]).blocked, false);
  assert.equal(inlineHandlerFindings(h, ["default-src 'self'"]).blocked, true, 'default-src 로 떨어짐');
  assert.equal(inlineHandlerFindings(h, ["script-src 'self' 'sha256-a='; script-src-attr 'unsafe-inline'"]).blocked, false, 'script-src-attr 가 먼저');
  assert.equal(inlineHandlerFindings(h, ["script-src 'self' 'unsafe-hashes' 'sha256-a='"]).blocked, false);
  assert.equal(inlineHandlerFindings(h, ['']).blocked, false, '정책 없음');
  assert.equal(inlineHandlerFindings('<template><b onclick="x"></b></template><!-- <i onclick="y"> --><script>a.onclick=1</script>', ["script-src 'self'"]).handlers, 0, 'template·주석·스크립트는 안 셈');
  assert.equal(inlineHandlerFindings('<template><i id=a><template><b></b></template><u onclick="z"></u></i></template><p onclick="w"></p>', ["script-src 'self'"]).handlers, 1, 'template 안 template 도 깊이로');
  assert.equal(inlineHandlerFindings('<script src="/app.js" onload="startApp()"></script>', ["script-src 'self'"]).handlers, 1, 'script 여는 태그의 onload');
  assert.equal(inlineHandlerFindings('<button data-example=" onclick=demo">가</button>', ["script-src 'self'"]).handlers, 0, '따옴표 안 글');
  assert.equal(inlineHandlerFindings('<button title="a > b" onclick="startApp()">가</button>', ["script-src 'self'"]).handlers, 1, '따옴표 안 >');
});

test('다른 사이트 연결 미리 열기', () => {
  const pg = 'https://a.github.io/site/';
  const gf = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR&display=swap">';
  assert.equal(preconnectFindings(gf, pg).length, 1, 'gstatic 미리 열기 없음');
  assert.equal(preconnectFindings('<link rel="preconnect" href="https://fonts.gstatic.com">' + gf, pg).length, 1, 'crossorigin 없음');
  assert.deepEqual(preconnectFindings('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' + gf, pg), []);
  assert.equal(preconnectFindings('<!-- ' + gf + ' -->', pg).length, 0, '주석은 안 셈');
  assert.equal(preconnectFindings(['a','b','c','d','e'].map(x => `<link rel=preconnect href="https://${x}.example">`).join(''), pg).length, 1, '다섯 곳');
  assert.equal(preconnectFindings('<link rel="preconnect" href="/">', pg).length, 1, '자기 사이트');
  assert.equal(preconnectFindings('<template>' + gf + '</template>', pg).length, 0, 'template 안은 안 불림');
  assert.equal(preconnectFindings('<template><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin></template>' + gf, pg).length, 1, 'template 안 미리 열기는 안 침');
  assert.equal(preconnectFindings('<script>var s=\'@import url("https://fonts.googleapis.com/css2?family=X")\'</script>', pg).length, 0, '스크립트 글 안 @import 는 안 셈');
  assert.equal(preconnectFindings('<style>@import url("https://fonts.googleapis.com/css2?family=X");</style>', pg).length, 1, 'style 안 @import');
});

test('persistFindings: JSON 기록 쓰기와 IndexedDB 를 세고, persist 부름을 찾는다', () => {
  const a = persistFindings("localStorage.setItem('rec', JSON.stringify(list)); localStorage.setItem('lang','ko');");
  assert.deepEqual(a, { writes: 1, idb: 0, persist: false });
  assert.equal(persistFindings("sessionStorage.setItem('t', JSON.stringify(x))").writes, 0);
  assert.equal(persistFindings("const r = indexedDB.open('db', 1)").idb, 1);
  assert.equal(persistFindings("save(); navigator.storage.persist().then(()=>{}); localStorage.setItem('k', JSON.stringify(v))").persist, true);
  // 주석 안의 persist 는 부른 게 아니다
  assert.equal(persistFindings("// navigator.storage.persist()\nlocalStorage.setItem('k', JSON.stringify(v))").persist, false);
  assert.equal(persistFindings("/* navigator.storage.persist() */").persist, false);
  // 주소 안의 // 는 주석이 아니다
  assert.equal(persistFindings("fetch('https://x.y/a'); navigator.storage.persist()").persist, true);
  // 세미콜론 없는 코드: 다음 문장의 JSON.stringify 는 이 setItem 인자가 아니다
  assert.equal(persistFindings("localStorage.setItem('lang', 'ko')\nconst x = JSON.stringify(y)").writes, 0);
  assert.equal(persistFindings("localStorage.setItem(k, JSON.stringify(f(a, ')')))").writes, 1);
  // HTML 주석 안의 persist 는 부른 게 아니다
  assert.equal(persistFindings("<!-- navigator.storage.persist() --><script>localStorage.setItem('k', JSON.stringify(v))</script>").persist, false);
});

test('metaCspOrderFindings: meta 정책 앞의 스크립트·스타일과 무시되는 지시어', () => {
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">';
  assert.deepEqual(metaCspOrderFindings(`<head><meta charset="utf-8">${csp}<script>x()</script></head>`), { before: [], ignored: [] });
  assert.deepEqual(metaCspOrderFindings(`<head><script>go()</script><link rel="stylesheet" href="a.css">${csp}</head>`).before, ['쪽 안 스크립트', '불러오는 link']);
  // 자료 블록(ld+json·text/x-dc)과 주석·template 안은 실행되지 않으니 빼고, 정책이 없으면 아무것도 안 셈
  assert.deepEqual(metaCspOrderFindings(`<head><script type="application/ld+json">{}</script><!-- <script>a()</script> --><template><style>p{}</style></template>${csp}</head>`).before, []);
  assert.deepEqual(metaCspOrderFindings('<head><script>go()</script></head>'), { before: [], ignored: [] });
  // meta 로 준 정책에서 무시되는 지시어
  assert.deepEqual(metaCspOrderFindings('<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; frame-ancestors \'none\'; report-uri /r"></head>').ignored, ['report-uri', 'frame-ancestors']);
  // meta 정책이 둘이면 둘째 것의 무시되는 지시어도 센다
  assert.deepEqual(metaCspOrderFindings(`<head>${csp}<meta http-equiv="Content-Security-Policy" content="frame-ancestors 'none'; sandbox"></head>`).ignored, ['frame-ancestors', 'sandbox']);
  // 스크립트 글 안의 '<body' 는 head 끝이 아니다
  assert.deepEqual(metaCspOrderFindings(`<head><script>const m = '<body class="p">';</script>${csp}</head>`).before, ['쪽 안 스크립트']);
  // 본문의 meta 글자는 정책이 아니다
  assert.deepEqual(metaCspOrderFindings(`<head><script>go()</script></head><body>${csp}</body>`), { before: [], ignored: [] });
});

test('sandboxEscapeFindings: 같은 출처 iframe 에 allow-scripts + allow-same-origin', () => {
  const u = 'https://a.example/p/';
  assert.deepEqual(sandboxEscapeFindings('<iframe sandbox="allow-scripts allow-same-origin" srcdoc="<p>x</p>"></iframe>', u), { tags: 1, dyn: 0 });
  assert.equal(sandboxEscapeFindings('<iframe sandbox="allow-scripts allow-same-origin" src="frame.html"></iframe>', u).tags, 1);
  // 다른 출처 문서는 스스로 sandbox 를 못 뗀다
  assert.equal(sandboxEscapeFindings('<iframe sandbox="allow-scripts allow-same-origin" src="https://b.example/x"></iframe>', u).tags, 0);
  // 둘 중 하나만 있으면 괜찮다(우리 미리보기 틀)
  assert.equal(sandboxEscapeFindings('<iframe sandbox="allow-scripts allow-forms" src="frame.html"></iframe>', u).tags, 0);
  assert.equal(sandboxEscapeFindings('<iframe src="frame.html"></iframe>', u).tags, 0);
  // template·주석 안은 빼고, 스크립트로 주는 것은 센다
  assert.equal(sandboxEscapeFindings('<template><iframe sandbox="allow-scripts allow-same-origin"></iframe></template><!-- <iframe sandbox="allow-same-origin allow-scripts"> -->', u).tags, 0);
  assert.equal(sandboxEscapeFindings('', u, ["f.setAttribute('sandbox', 'allow-scripts allow-same-origin')"]).dyn, 1);
  assert.equal(sandboxEscapeFindings('<script>f.sandbox = "allow-same-origin allow-scripts allow-forms";</script>', u).dyn, 1);
  // srcdoc 의 HTML 안 > 가 먼저 와도 sandbox 를 읽는다
  assert.equal(sandboxEscapeFindings('<iframe srcdoc="<p>Preview</p>" sandbox="allow-scripts allow-same-origin"></iframe>', u).tags, 1);
  // 주석·template 안의 스크립트는 실행되지 않는다
  assert.equal(sandboxEscapeFindings('<!-- <script>f.sandbox = "allow-scripts allow-same-origin";</script> --><template><script>g.sandbox = "allow-scripts allow-same-origin";</script></template>', u).dyn, 0);
  assert.equal(sandboxEscapeFindings('', u, ["// f.setAttribute('sandbox', 'allow-scripts allow-same-origin')", "f.setAttribute('sandbox', 'allow-scripts allow-forms')"]).dyn, 0);
});

test('uncompressedAssets: 압축 없이 오는 같은 사이트 JS·CSS(1.4KB 넘는 것만)', () => {
  const l = [
    { kind: 'js', url: 'a.js', bytes: 50000, encoding: '' },
    { kind: 'css', url: 'b.css', bytes: 9000, encoding: 'gzip' },
    { kind: 'js', url: 'c.js', bytes: 800, encoding: '' },
    { kind: 'img', url: 'd.png', bytes: 90000, encoding: '' },
    { kind: 'css', url: 'e.css', bytes: 3000, encoding: 'br' },
    { kind: 'css', url: 'f.css', bytes: 3000 },
  ];
  assert.deepEqual(uncompressedAssets(l), ['a.js', 'f.css']);
  assert.deepEqual(uncompressedAssets([]), []);
});
