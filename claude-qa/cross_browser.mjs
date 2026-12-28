// 다른 브라우저(크로미움·파이어폭스·웹킷·예전 크롬)로 공개 화면을 열어 단추·탭이 눌리는지, 콘솔 오류·정책 위반이 몇 건인지 센다.
// 쓰기: node claude-qa/cross_browser.mjs <주소> [예전크롬실행파일]
import { chromium, firefox, webkit } from 'playwright';
const url = process.argv[2]; const oldChrome = process.argv[3] || '';
const engines = [['chromium', chromium, {}], ['firefox', firefox, {}], ['webkit', webkit, {}]];
if (oldChrome) engines.push(['old-chrome', chromium, { executablePath: oldChrome }]);
const rows = [];
for (const [name, type, opt] of engines) {
  let browser;
  try { browser = await type.launch({ headless: true, ...opt }); } catch (e) { rows.push(`${name} | 열지 못함 | ${String(e.message).split('\n')[0].slice(0, 120)}`); continue; }
  const ver = browser.version();
  for (const vp of [{ w: 1280, h: 900, m: false }, { w: 390, h: 844, m: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, ...(vp.m && name !== 'firefox' ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addInitScript(() => { window.__v = []; document.addEventListener('securitypolicyviolation', e => window.__v.push(e.violatedDirective + ' ' + (e.sample || '').slice(0, 30)), true); });
    const page = await ctx.newPage(); const errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
    page.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 150)));
    let note = '';
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }); await page.waitForTimeout(3000);
      // 탭·단추 눌러 보기: 누를 때마다 본문이 바뀌는지
      const labels = await page.$$eval('[role=tab], nav button, header button, button', els => [...new Set(els.filter(e => e.offsetParent !== null).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(t => t && t.length < 20))].slice(0, 12));
      let changed = 0, tried = 0;
      for (const t of labels) {
        const before = await page.evaluate(() => document.body.innerText.length + '|' + location.hash);
        try { await page.getByText(t, { exact: true }).first().click({ timeout: 3000 }); tried++; } catch { continue; }
        await page.waitForTimeout(500);
        const after = await page.evaluate(() => document.body.innerText.length + '|' + location.hash);
        if (after !== before) changed++;
      }
      const v = await page.evaluate(() => window.__v || []);
      note = `눌러 봄 ${tried} · 화면 바뀜 ${changed} · 콘솔 오류 ${errs.length} · 정책 위반 ${v.length}` + (errs.length ? ` · 예: ${errs[0]}` : '') + (v.length ? ` · 위반 예: ${v[0]}` : '');
    } catch (e) { note = '오류: ' + String(e.message).split('\n')[0].slice(0, 120); }
    rows.push(`${name} ${ver} | ${vp.w}px | ${page.url().replace(/^https?:\/\/[^/]+/, '')} | ${note}`);
    await ctx.close();
  }
  await browser.close();
}
console.log('브라우저 | 폭 | 쪽 | 결과'); for (const r of rows) console.log(r);
