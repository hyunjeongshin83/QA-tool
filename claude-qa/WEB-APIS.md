# 최신 표준 Web API 24종 — QA·실험 참고

대표님이 2026-12-23 에 주신 「최신 표준 Web API 통합 가이드」를 이 저장소 기준으로 옮긴 것입니다.
목록 전체는 [`db/web_apis.csv`](db/web_apis.csv) (24줄 · 공식 문서 주소 포함).

## 먼저 알아둘 것

- **지원 현황(Baseline·Interop·Chromium 전용)은 원문서에 적힌 그대로**이고 이 저장소에서 다시 확인하지 않았습니다(`verified` 열). 앱에 쓰기 전에 해당 MDN 쪽의 「Browser compatibility」를 직접 확인합니다.
- 특히 확인이 필요한 것: fetchLater(실험 단계), Compression Streams 의 Zstandard, WebTransport·Trusted Types 의 「Baseline 2026」 표기.
- **이 목록은 「쓸 수 있는 도구 상자」이지 「쓰라는 지시」가 아닙니다.** 각 앱 저장소에서 쓸 때는 기존 규칙을 따릅니다 — 기본 흐름을 안 바꾸는 플래그/`labs/` 뒤 실험, 요금 없음, 건강 데이터를 새 제3자에게 보내지 않음, 결제·로그인 길목은 확인 뒤에만.
- 공개 저장소라 이 문서에는 일반 정보만 있습니다(앱의 열쇠·계정·참여자 정보 없음).

## 분류

| 갈래 | id | 용도 |
|---|---|---|
| 애니메이션 · UI (11) | 1~10, 12 | 전환·스크롤 모션·팝오버·위치·텍스트 강조·입력기·떠 있는 창·그래픽 |
| 성능 · 네트워크 (7) | 13~18, 20 | 사전 렌더링·프레임 지연 측정·이탈 시 전송·스트리밍·리포트·압축 |
| 그 밖 (6) | 11, 19, 21~24 | 미디어 코덱·날짜/시간·로컬 파일·서드파티 저장소·XSS 방어·패스키 |

(원문서의 「애니메이션·UI 11종」 표에는 11번 WebCodecs 가 빠져 있어 10종 + EyeDropper 로 11종이 됩니다. `db/web_apis.csv` 의 `domain` 열이 이 구분입니다.)

## QA 에서 어떻게 쓰나

| 쓰임 | 무엇을 | 근거 |
|---|---|---|
| 점검기에 더할 후보 | **LoAF**(14)로 50ms 넘는 프레임을 세어 INP 병목을 잰다 — `run_qa.mjs` 는 지금 넘침·글자·눌림 크기·겹침만 잼 | 크로미움만 · 읽기만 하므로 안전 |
| 점검 기준(`qa_cases.csv` C21) | 새 API 를 쓰는 화면은 **지원 확인(feature detection)과 폴백**이 있는지 | 아래 예제의 `if (!document.startViewTransition)` |
| 이미 앱에서 실험한 것 | View Transitions(1)·Speculation Rules(13) — 츄구미 #208·#183, dialog 계열(3)은 #195 | 각 이슈에 측정값 |
| 접근성 점검 | 움직임을 쓰는 API(1·2·9)는 `prefers-reduced-motion` 에서 멈추는지 | 각 앱 APP-STYLE |
| 조심 | 패스키(24)·Trusted Types(23)·prerender(13)는 로그인·결제 길목에서 확인 없이 켜지 않음 | 각 앱 CLAUDE.md §2 |

각 API 의 「우리 앱에 해당하는 곳」은 CSV 의 `qa_use` 열에 한 줄씩 적었습니다. 해당 없는 것은 「해당 없음」이라고 적었습니다.

## 실무 예제 (원문서에서 옮김)

### View Transitions — 지원 확인 후 폴백
```js
function switchTab(updateDomCallback) {
  if (!document.startViewTransition) { updateDomCallback(); return; }
  document.startViewTransition(() => { updateDomCallback(); });
}
```
React 에서는 `flushSync` 로 상태 갱신을 감싼 뒤 `startViewTransition` 안에서 부릅니다.

### Scroll-driven Animations — 스크롤 진행 막대
```js
const bar = document.querySelector('#scroll-progress');
if (typeof ScrollTimeline !== 'undefined') {
  bar.animate({ transform: ['scaleX(0)', 'scaleX(1)'] },
    { fill: 'forwards', timeline: new ScrollTimeline({ source: document.documentElement, axis: 'block' }) });
}
```
원문서 예제는 지원 확인이 없습니다 — 위처럼 `typeof ScrollTimeline` 확인을 더했습니다.

### Popover + CSS Anchor Positioning
```html
<button popovertarget="user-menu" style="anchor-name: --menu-btn;">메뉴 열기</button>
<div id="user-menu" popover style="position-anchor: --menu-btn; top: anchor(bottom); left: anchor(left);">…</div>
```
Esc·바깥 누름 닫기는 브라우저 기본. 앵커 위치는 지원하지 않는 브라우저에서 위치가 틀어지므로 폴백(일반 위치) 확인.

### Speculation Rules + LoAF
```js
if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
  const s = document.createElement('script'); s.type = 'speculationrules';
  s.textContent = JSON.stringify({ prerender: [{ where: { href_matches: '/products/*' }, eagerness: 'moderate' }] });
  document.head.appendChild(s);
}
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) if (e.duration > 50) console.warn('긴 프레임(ms):', e.duration);
}).observe({ type: 'long-animation-frame', buffered: true });
```
`prerender` 는 페이지를 미리 실행하므로 **결제·로그인·예약 화면이나 부작용(알림·기록 쓰기)이 있는 주소에는 쓰지 않습니다** (`prefetch` 가 안전한 쪽 — 츄구미 #183).

## 이 문서를 고치는 법

지원 현황을 확인했으면 `db/web_apis.csv` 의 `verified` 칸에 날짜와 확인한 곳을 적고 `status_per_source` 는 그대로 둡니다(원문서 기록 보존). 새 API 를 더하면 id 를 이어 붙입니다.
