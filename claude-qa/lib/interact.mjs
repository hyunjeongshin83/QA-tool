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
