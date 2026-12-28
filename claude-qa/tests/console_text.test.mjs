import test from 'node:test';
import assert from 'node:assert/strict';
import { withResourceUrl } from '../lib/console_text.mjs';

test('안 열린 파일 주소를 콘솔 오류에 붙임', () => {
  assert.equal(withResourceUrl('Failed to load resource: the server responded with a status of 404 ()', 'https://a.example/x/data.json?v=3#k'),
    'Failed to load resource: the server responded with a status of 404 () ← https://a.example/x/data.json');
  assert.equal(withResourceUrl('Uncaught TypeError: x', 'https://a.example/app.js'), 'Uncaught TypeError: x', '다른 오류는 그대로');
  assert.equal(withResourceUrl('Failed to load resource: 404', ''), 'Failed to load resource: 404', '주소 없으면 그대로');
});
