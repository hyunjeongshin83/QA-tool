// 실제로 눌러 보고 Tab 으로 돌아보는 검사(통합 기준 v3.2). 근거는 SCORE-V3.md.
//  - INP(web.dev): 클릭·탭·키 입력부터 다음 화면이 그려질 때까지. 좋음 ≤200ms, 개선 필요 ≤500ms.
//    실험실에서는 「누른 것」에 따라 값이 달라지므로, 위험하지 않은 단추 몇 개만 눌러 가장 느린 것을 쓴다.
//  - WCAG 2.2 2.4.11 초점 가림(AA): Tab 으로 초점이 간 것이 작성자가 만든 것(고정 머리말 등)에 「모두」 가리면 실패.
//  - WCAG 2.4.7 초점 보임(AA): 초점이 가도 모양이 전혀 안 바뀌면 실패.

// 누르면 안 되는 단추(보내기·결제·삭제·로그인 등). 이 검사는 페이지를 바꾸지 않는 단추만 누른다.
export const RISKY = /(질문하기|문의하기|요청하기|만들기|생성|보내|전송|제출|결제|구매|주문|삭제|지우|탈퇴|로그인|로그아웃|가입|신청|등록|저장|초기화|리셋|확인$|동의|send|submit|pay|buy|order|checkout|delete|remove|sign ?(in|up|out)|log ?(in|out)|register|save|reset|clear|confirm|accept|agree|apply|generate|create)/i;
export const safeLabel = t => !!String(t || '').trim() && !RISKY.test(String(t).trim());

// Event Timing 항목들 → 상호작용(interactionId)마다 가장 긴 것 → 그중 최댓값(상호작용이 50개 미만이면 web.dev 의 INP 와 같음)
export function inpFromEntries(entries) {
  const by = new Map();
  for (const e of entries || []) {
    if (!e || !e.interactionId) continue;
    by.set(e.interactionId, Math.max(by.get(e.interactionId) || 0, e.duration || 0));
  }
  const v = [...by.values()].sort((a, b) => b - a);
  if (!v.length) return null;
  const skip = Math.floor(v.length / 50); // 50번마다 가장 큰 것 하나는 뺀다(web.dev)
  return v[Math.min(skip, v.length - 1)];
}

// 브라우저 안에서 돌리는 함수들(page.evaluate 로 보냄). 바깥 변수를 쓰지 않는다.
export function pageCollectTargets(riskySrc, max) {
  const risky = new RegExp(riskySrc, 'i');
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width >= 8 && r.height >= 8 && s.visibility !== 'hidden' && s.display !== 'none'; }; // 아래쪽에 있어도 누르기 전에 화면으로 끌어온다
  const out = [];
  for (const el of document.querySelectorAll('button, [role="button"], [role="tab"], summary, [aria-expanded]')) {
    // 양식에 딸린 제출 단추는 누르지 않는다. form 속성으로 밖에서 묶인 단추도 el.form 으로 잡는다(<button> 은 type 이 없으면 submit)
    const f = el.form || el.closest('form');
    if (f && el.tagName === 'BUTTON' && (el.type === 'submit' || !el.getAttribute('type'))) continue;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    const label = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!label || risky.test(label) || !vis(el)) continue;
    el.setAttribute('data-qa-inp', String(out.length)); out.push(label);
    if (out.length >= max) break;
  }
  return out;
}

// Tab 한 번 누른 뒤 부르는 함수: 지금 초점이 간 것을 따진다.
// obscured: 초점 간 것의 가운데·네 귀퉁이가 모두 다른 것(고정 머리말 등)에 덮였거나 화면 밖. invisible: 초점이 와도 모양이 그대로.
export function pageFocusCheck() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { none: true };
  if (el.tagName === 'IFRAME') return { none: false, skip: true, key: 'iframe' };
  // 초점 표시는 요소 자신·::before/::after·감싼 부모(:focus-within)에 그릴 수 있다 → 그 모두의 모양을 본다
  const one = (n, pseudo) => { const s = getComputedStyle(n, pseudo); return [s.outlineStyle === 'none' ? 'none' : s.outlineStyle + s.outlineWidth + s.outlineColor + s.outlineOffset, s.boxShadow, s.backgroundColor, s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor, s.borderTopWidth, s.borderLeftWidth, s.color, s.textDecorationLine, s.opacity, s.transform, pseudo ? s.content : ''].join('|'); };
  const sig = () => { const parts = [one(el), one(el, '::before'), one(el, '::after')]; let n = el.parentElement; for (let k = 0; n && k < 2; k++, n = n.parentElement) parts.push(one(n)); return parts.join('#'); };
  const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.getAttribute('name') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 30);
  const path = []; for (let n = el; n && n.nodeType === 1 && path.length < 6; n = n.parentElement) path.push(n.tagName + ([...(n.parentElement ? n.parentElement.children : [])].indexOf(n)));
  const key = path.join('<');
  const r = el.getBoundingClientRect();
  let obscured = false, by = '';
  if (r.width >= 1 && r.height >= 1) {
    const pts = [[0.5, 0.5], [0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]].map(([fx, fy]) => [r.left + r.width * fx, r.top + r.height * fy]);
    const inView = pts.filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
    if (!inView.length) { obscured = true; by = '화면 밖'; }
    else {
      const hits = inView.map(([x, y]) => document.elementFromPoint(x, y));
      if (hits.every(h => h && h !== el && !el.contains(h) && !h.contains(el))) {
        obscured = true; let n = hits[0]; let fixed = '';
        for (; n && n !== document.body; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') { fixed = p; break; } }
        by = (fixed ? fixed + ' ' : '') + (hits[0].getAttribute('aria-label') || hits[0].tagName.toLowerCase());
      }
    }
  }
  const on = sig(); el.blur(); const off = sig(); el.focus({ preventScroll: true });
  return { none: false, key, name, tag: el.tagName.toLowerCase(), obscured, by, invisible: on === off };
}

// Tab 결과들 → 규칙 감점(axe 와 같은 모양: { id, impact, nodes, names })
export function focusRules(checks) {
  const seen = new Map();
  for (const c of checks || []) if (c && !c.none && !c.skip && c.key && !seen.has(c.key)) seen.set(c.key, c);
  const list = [...seen.values()];
  const ob = list.filter(c => c.obscured), inv = list.filter(c => c.invisible && !c.obscured);
  const out = [];
  if (ob.length) out.push({ id: 'focus-not-obscured', impact: 'serious', nodes: ob.length, names: ob.slice(0, 3).map(c => `${c.name}(${c.by})`) });
  if (inv.length) out.push({ id: 'focus-visible', impact: 'serious', nodes: inv.length, names: inv.slice(0, 3).map(c => c.name) });
  return { rules: out, reached: list.length };
}

// ── v3.3: 리플로(WCAG 1.4.10)·글자 간격(1.4.12)
// 2차원 배치가 뜻에 필요한 것(표·코드·그림·지도·동영상·틀·도구 막대)은 리플로에서 뺀다(W3C Understanding 1.4.10 의 예외).
export function pageReflowCheck() {
  const W = document.documentElement.clientWidth; // runLayout 이 데스크톱 배치 폭 320 으로 연다(1280px 를 400% 확대한 것과 같음)
  const exempt = el => !!el.closest('table, pre, code, svg, canvas, video, iframe, object, embed, map, [role="toolbar"], [role="grid"], [role="application"], math');
  const scrollsItself = el => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll|hidden|clip)/.test(s.overflowX) && n.clientWidth < n.scrollWidth + 1) return true; } return false; };
  const pageScroll = document.documentElement.scrollWidth > W + 1;
  const bad = [];
  if (pageScroll) {
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      // 상자 자신이 넘치거나, 상자는 맞는데 안의 글(끊기지 않는 긴 글·nowrap)이 넘치는 것
      const right = el => { const b = el.getBoundingClientRect(); const t = getComputedStyle(el); return Math.max(b.right, t.overflowX === 'visible' ? b.left + el.scrollWidth : b.right); };
      if (r.width < 1 || right(el) <= W + 1 || exempt(el) || scrollsItself(el)) continue;
      if (s.position === 'fixed' || s.visibility === 'hidden' || s.display === 'none') continue;
      // 넘친 것 중 가장 바깥(부모는 안 넘친 것)만 센다
      const p = el.parentElement; if (p && p !== document.body && p.getBoundingClientRect().right > W + 1 && !exempt(p)) continue;
      bad.push((el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 30) || el.tagName.toLowerCase());
      if (bad.length >= 20) break;
    }
  }
  return { width: W, scrollWidth: document.documentElement.scrollWidth, pageScroll, bad };
}

// 글자 간격을 W3C 값으로 넓히기 전·후를 견줘, 새로 잘리는 글(넘침 숨김 상자에 갇힌 글)을 찾는다.
export const SPACING_CSS = '*:not(svg):not(svg *){line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}';
export function pageClipScan() {
  const out = {};
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) continue; // 글자를 직접 품은 것만
    const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') continue;
    let n = el, clipped = false;
    for (let k = 0; n && n !== document.body && k < 4; k++, n = n.parentElement) {
      const t = getComputedStyle(n);
      const hid = v => /(hidden|clip)/.test(v);
      if ((hid(t.overflowY) && n.scrollHeight > n.clientHeight + 2) || (hid(t.overflowX) && n.scrollWidth > n.clientWidth + 2) || (t.webkitLineClamp && t.webkitLineClamp !== 'none' && n.scrollHeight > n.clientHeight + 2)) { clipped = true; break; }
    }
    if (!clipped) continue;
    const path = []; for (let m = el; m && m.nodeType === 1 && path.length < 6; m = m.parentElement) path.push(m.tagName + ([...(m.parentElement ? m.parentElement.children : [])].indexOf(m)));
    out[path.join('<')] = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  }
  return out;
}
// 전·후 결과 → 새로 잘린 것
export function newlyClipped(before, after) {
  return Object.keys(after || {}).filter(k => !(before && k in before)).map(k => after[k]);
}
export function layoutRules(reflow, clippedNames) {
  const out = [];
  if (reflow && reflow.pageScroll && reflow.bad.length) out.push({ id: 'reflow', impact: 'serious', nodes: reflow.bad.length, names: reflow.bad.slice(0, 3) });
  if (clippedNames && clippedNames.length) out.push({ id: 'text-spacing', impact: 'serious', nodes: clippedNames.length, names: clippedNames.slice(0, 3) });
  return out;
}

// ── WCAG 2.2.2 멈추기·정지·숨기기(A): 저절로 시작해 5초 넘게 움직이고 다른 내용과 함께 보이는 것에는 멈출 길이 있어야 한다.
// 「움직임 줄이기」(prefers-reduced-motion: reduce)를 켠 채로 쪽을 열어, 그래도 5초 넘게(또는 끝없이) 도는 위치·크기 움직임을 센다.
// 쪽 어디에도 멈춤 단추가 없을 때만 감점. JS 로 직접 옮기는 것은 못 봄(근사).
export const MOVE_PROPS = /transform|translate|rotate|scale|^left|^top|^right|^bottom|margin|backgroundPosition|background-position|width|height|inset|offset/i;
export function pageMotionScan() {
  const MOVE = /transform|translate|rotate|scale|^left|^top|^right|^bottom|margin|backgroundPosition|background-position|width|height|inset|offset/i;
  const PAUSE = /멈춤|멈추기|일시\s*정지|정지|재생\s*중지|pause|stop/i;
  const label = el => ((el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('alt'))) || el.textContent || el.value || '').replace(/\s+/g, ' ').trim();
  // 멈춤 단추는 보이고 눌리는 것만(숨거나 disabled 인 것은 멈출 길이 아님)
  const usable = b => { if (b.disabled || b.getAttribute('aria-disabled') === 'true') return false; const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let n = b; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; } return true; };
  const hasPause = [...document.querySelectorAll('button,[role=button],a,input[type=button],input[type=checkbox]')].some(b => usable(b) && (PAUSE.test(label(b)) || PAUSE.test(b.closest('label') ? b.closest('label').textContent : '')));
  const shown = el => { if (!el || !el.getBoundingClientRect) return false; const r = el.getBoundingClientRect(); if (r.width * r.height < 48 * 48) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; } return true; };
  const name = el => { const t = label(el).slice(0, 30); return t || (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '')); };
  const moving = []; const seen = new Set();
  for (const a of (document.getAnimations ? document.getAnimations() : [])) {
    if (a.playState !== 'running' || !a.effect) continue;
    // 지연 시간은 빼고 실제로 움직이는 길이(activeDuration)로, 지금 움직이는 중(active)인 것만
    const tm = a.effect.getComputedTiming(); if (!(tm.activeDuration === Infinity || tm.activeDuration > 5000)) continue;
    if (tm.localTime === null || tm.localTime < tm.delay || tm.localTime >= tm.delay + tm.activeDuration) continue;
    let keys = []; try { keys = a.effect.getKeyframes().flatMap(k => Object.keys(k)).filter(k => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)); } catch (e) {}
    if (!keys.some(k => MOVE.test(k))) continue; // 색·투명도만 바뀌는 것은 움직임이 아님
    const tg = a.effect.target; const el = tg && (tg.nodeType === 1 ? tg : tg.element);
    if (!shown(el) || seen.has(el)) continue; seen.add(el); moving.push(name(el));
  }
  for (const v of document.querySelectorAll('video')) {
    if (!v.paused && !v.controls && (v.loop || v.duration > 5) && shown(v) && !seen.has(v)) { seen.add(v); moving.push(name(v)); }
  }
  for (const m of document.querySelectorAll('marquee')) if (shown(m) && !seen.has(m)) { seen.add(m); moving.push(name(m)); }
  return { hasPause, moving };
}
export function motionRules(scan) {
  if (!scan || scan.hasPause || !scan.moving.length) return [];
  return [{ id: 'pause-stop-hide', impact: 'serious', nodes: scan.moving.length, names: scan.moving.slice(0, 3) }];
}

// ── WCAG 2.2 3.3.8 접근 가능한 인증(AA): 비밀번호 칸에 붙여넣기를 막거나 비밀번호 관리자 자동 채움을 끄면(autocomplete="off") 외워서 치게 만들어 실패.
// 보이는 비밀번호 칸마다 실제로 붙여넣기 이벤트를 보내 막히는지(preventDefault) 보고, autocomplete="off" 도 센다.
export function pageAuthCheck() {
  const out = [];
  for (const el of document.querySelectorAll('input[type=password]')) {
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    let hidden = false; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const st = getComputedStyle(n); if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity === 0) { hidden = true; break; } }
    if (hidden) continue; // 지금 보이지 않는 칸(닫힌 로그인 창 등)은 보지 않음
    // API 키·토큰 입력칸은 이 사이트에 로그인하는 칸(인증)이 아니라 설정값이라 3.3.8 대상이 아님
    // 이름·id·라벨만 보고(placeholder 의 설명 글은 안 봄), API 키·토큰을 분명히 말하고 비밀번호·암호를 말하지 않을 때만 뺀다
    const lbl = [el.name, el.id, el.getAttribute('aria-label'), ...(el.labels ? [...el.labels].map(l => l.textContent) : [])].join(' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const apiish = /\bapi\b|api[\s_-]?key|access[\s_-]?(key|token)|secret[\s_-]?key|\btoken\b|토큰|api\s*키|(^|\s)키(\s|$)/i.test(lbl);
    if (apiish && !/pass|비밀번호|암호|\bpin\b/i.test(lbl)) continue;
    const ac = (el.getAttribute('autocomplete') || (el.form && el.form.getAttribute('autocomplete')) || '').trim().toLowerCase();
    let pasteBlocked = false;
    try { const dt = new DataTransfer(); dt.setData('text/plain', 'x'); const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); el.dispatchEvent(ev); pasteBlocked = ev.defaultPrevented; } catch (e) {}
    if (ac === 'off' || pasteBlocked) out.push({ name: (el.getAttribute('aria-label') || el.name || el.id || '비밀번호').slice(0, 30), autocompleteOff: ac === 'off', pasteBlocked });
  }
  return out;
}
export function authRules(list) {
  if (!list || !list.length) return [];
  return [{ id: 'accessible-auth', impact: 'serious', nodes: list.length, names: list.slice(0, 3).map(x => x.name + (x.pasteBlocked ? '(붙여넣기 막힘)' : '(자동 채움 끔)')) }];
}

// 로그인 창을 여는 단추(폼 제출 단추·링크가 아닌 것)를 최대 2개 찾아 표시하고 {id, label} 을 돌려준다. 3.3.8 검사를 단추로 여는 로그인 창까지 넓히려고.
export function pageLoginOpeners() {
  const LOGIN = /로그인|log\s?-?in|sign\s?-?in/i;
  const out = [];
  for (const b of document.querySelectorAll('button,[role=button]')) {
    if (b.closest('a') || (b.tagName === 'BUTTON' && (b.type === 'submit') && b.form)) continue;
    const t = (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > 30 || !LOGIN.test(t) || /로그아웃|logout|sign\s?out/i.test(t)) continue;
    const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    // 같은 이름 단추가 여럿이어도 고른 그 단추를 누르도록 표시를 단다
    b.setAttribute('data-qa-login', String(out.length)); out.push({ id: String(out.length), label: t }); if (out.length >= 2) break;
  }
  return out;
}
