import test from 'node:test';
import assert from 'node:assert/strict';
import { headPart, hasHttpEquiv, hasMetaName, charsetDeclared } from '../lib/html_head.mjs';

const CSP = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">';

test('head 안의 CSP·referrer 는 센다', () => {
  const h = `<!doctype html><html><head>${CSP}<meta name="referrer" content="no-referrer"></head><body></body></html>`;
  assert.equal(hasHttpEquiv(h, 'Content-Security-Policy'), true);
  assert.equal(hasMetaName(h, 'referrer'), true);
});

test('본문 코드 문자열 안의 CSP 는 세지 않는다 (builder.html 같은 경우)', () => {
  const h = `<!doctype html><html><head><title>x</title></head><body><script>const NOSEND = '${CSP}';</script><textarea>${CSP}<meta name="referrer" content="x"></textarea></body></html>`;
  assert.equal(hasHttpEquiv(h, 'Content-Security-Policy'), false);
  assert.equal(hasMetaName(h, 'referrer'), false);
});

test('head 안의 script·주석에 적힌 글자도 세지 않는다', () => {
  const h = `<html><head><!-- ${CSP} --><script>var a='${CSP}';</script></head><body></body></html>`;
  assert.equal(hasHttpEquiv(h, 'Content-Security-Policy'), false);
});

test('</head> 가 없어도 <body> 앞까지만 본다', () => {
  const h = `<html><head><meta charset="utf-8"><body><div>${CSP}</div></body>`;
  assert.equal(hasHttpEquiv(h, 'Content-Security-Policy'), false);
  assert.ok(!headPart(h).includes('div'));
});

test('content 가 빈 CSP 는 없는 것으로 본다', () => {
  const h = '<html><head><meta http-equiv="Content-Security-Policy" content=""></head></html>';
  assert.equal(hasHttpEquiv(h, 'Content-Security-Policy'), false);
});

test('글자 인코딩 선언: 헤더·BOM·첫 1024바이트 안 meta 면 통과(Lighthouse charset)', () => {
  assert.equal(charsetDeclared('<!doctype html><title>x</title>', 'text/html; charset=utf-8'), true);
  assert.equal(charsetDeclared('\ufeff<!doctype html>', 'text/html'), true);
  assert.equal(charsetDeclared('<!doctype html><head><meta charset="utf-8">', 'text/html'), true);
  assert.equal(charsetDeclared('<!doctype html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">', ''), true);
  assert.equal(charsetDeclared('<!doctype html><head><title>x</title>', 'text/html'), false);
  const late = '<!doctype html><head><!--' + '가'.repeat(400) + '--><meta charset="utf-8">';
  assert.equal(charsetDeclared(late, 'text/html'), false);
  assert.equal(charsetDeclared('<!doctype html><head><!-- <meta charset="utf-8"> --><title>x</title>', 'text/html'), false);
  assert.equal(charsetDeclared('<!doctype html><head><meta name="example" data-charset="utf-8">', 'text/html'), false);
  assert.equal(charsetDeclared('<!doctype html><head><script>var a=\'<meta charset="utf-8">\'</script>', 'text/html'), false);
  assert.equal(charsetDeclared('<!doctype html><head><meta http-equiv="Content-Type" content="text/html">', ''), false);
});
