# 통합 100점 기준 v3

화면 쓰임새·접근성·성능·보안·네트워크·저장소·유지보수를 **한 장 100점**으로 합친 기준이에요.
점수는 실제로 부족한 항목 때문에만 내려가요. 억지로 깎는 항목은 없어요.

| 판 | 만점 | 내용 |
|---|---|---|
| v1 | 100 | 화면 점검(`run_qa.mjs`, 가장 낮은 폭) |
| v2 | 200 | 화면 100 + 심화 100(`deep_scan.mjs`) |
| v3 | 100 | 아래 7개 영역. 한글 글꼴 없는 점검 컴퓨터, 성능 한 번 측정(2026-12-25 11:20Z 첫 실행 60~90점) |
| **v3.1** | **100** | 배점은 v3 그대로. 측정 조건만 바꿈: 점검 컴퓨터에 한글 글꼴(Noto Sans CJK)을 깔고, 성능은 세 번 재서 항목마다 가운데 값 |

`db/score_runs.csv` 의 `rubric` 칸에 판 번호를 남겨요. v1·v2 점수는 `qa_runs.csv`·`deep_runs.csv` 에 그대로 있어서 견줄 수 있어요.

## 배점

| 영역 | 점수 | 어떻게 재나 |
|---|---|---|
| 접근성 | 25 | axe-core 로 WCAG 2.0·2.1·2.2 A·AA 규칙(`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`)을 휴대폰·PC 폭에서 돌려요. 어긴 규칙 하나마다 한 번: 치명 5, 심각 3, 보통 2, 가벼움 1. v3.2 부터 PC 폭에서 Tab 을 최대 40번 눌러 **초점이 모두 가려지는 곳**(WCAG 2.2 2.4.11, `focus-not-obscured`)과 **초점이 와도 모양이 그대로인 곳**(2.4.7, `focus-visible`)도 봐요. v3.3 부터 **320px 폭에서 쪽 전체가 가로로 넘치는지**(1.4.10, `reflow`)와 **글자 간격을 넓혔을 때 새로 잘리는 글**(1.4.12, `text-spacing`)도 봐요. v3.4 부터 **움직임 줄이기를 켜도 5초 넘게 도는 위치·크기 움직임이 있는데 멈춤 단추가 없는 곳**(2.2.2, `pause-stop-hide`)도 봐요. v3.5 부터 **비밀번호 칸에 붙여넣기를 막거나 자동 채움을 끈 곳**(3.3.8, `accessible-auth`)도 봐요. 각각 심각 3 |
| 화면 쓰임새 | 15 | 화면 점검 점수(가장 낮은 폭) × 0.15 1/2 더함: 쪽을 열자마자(누르기 전) 위치·알림 권한을 물으면 1점(창은 띄우지 않고 거절한 것처럼 돌려줌). 1/1 오후 더함: 그림이 원래 비율과 2px 이상 다르게 늘어나 보이면 1점(Lighthouse image-aspect-ratio 와 같은 셈, 5번 잰 가운데 절반 넘게 그럴 때). SVG·CSS 바탕·원래나 보이는 크기가 5px 이하·object-fit 쓴 그림·숨긴 그림은 빼고, 돌리기 전 놓인 크기로 재요. 아직 안 불린(lazy) 그림은 Lighthouse 처럼 재지 않아요. 1/1 밤 더함: 붙여넣기를 막은 입력칸이 있으면 1점(Lighthouse paste-preventing-inputs, 비밀번호 칸은 접근 가능한 인증 검사가 따로 봄, 읽기 전용·꺼진 칸 뺌). |
| 성능 | 20 | 휴대폰 폭·CPU 4배 느리게·느린 4G(왕복 150ms, 1.6Mbps) 가정. LCP 8 · CLS 6 · TBT 6. 좋음 기준 안이면 만점, 1.6배 안이면 절반, 넘으면 0. 못 재면 0. v3.2 부터 위험하지 않은 단추를 최대 5개 실제로 눌러 **INP** 를 재요(Event Timing). 재면 TBT 3 · INP 3(200ms 이하 3, 500ms 이하 1, 넘으면 0), 누를 단추가 없으면 TBT 6. 12/30 더함: 첫 화면 가장 큰 그림(LCP)이 loading="lazy" 면 1점(5번 중 절반 넘게 그럴 때). 12/30 밤 더함: body 아래 요소가 1,400개를 넘으면 1점(5번 가운데 값). 12/31 더함: 보이는 크기(× 화소 밀도)보다 큰 그림을 받아 4KiB 넘게 헛받으면 1점. 같은 사이트 JPEG·PNG·BMP 를 WebP(품질 0.85)로 다시 만들어 8KiB 넘게 줄면 1점. 12/31 저녁 더함: LCP 그림에 fetchpriority="high" 가 없거나(그림·preload 둘 다) 처음 받은 HTML 에 그 주소가 없으면 1점(lazy 와 합쳐 1점까지, 5번 중 절반 넘게 그럴 때). 12/31 밤 더함: 쪽을 열었다가 다른 쪽으로 갔다 돌아와 뒤로 가기 캐시(bfcache)를 못 쓰고, 그 까닭이 쪽이 고칠 수 있는 것(PageSupportNeeded, 예: unload 이벤트)이면 1점. |
| 보안 | 20 | 심화 점검 보안 40점 × 0.35(14점) + 권장 응답 헤더 6점(nosniff 2 · 틀 넣기 막기 2 · Permissions-Policy 1 · COOP 1) |
| 네트워크 | 10 | 심화 점검 네트워크 30점 × 1/3 |
| 저장소 | 5 | 심화 점검 저장소 15점 × 1/3 (비밀값 후보가 나오면 0) |
| 유지보수 | 5 | 심화 점검 유지보수 15점 × 1/3. 1/1 더함: 쪽을 열 때 크롬이 없앨 예정인 기능(DevTools 문제의 DeprecationIssue, 예: 화면을 멈추는 동기 XMLHttpRequest)을 쓰면 1점. |

## 근거(읽은 쪽만)

- web.dev, Web Vitals — 좋음 기준 LCP 2.5초, INP 200ms, CLS 0.1, 75번째 백분위로 판단. TBT 는 실험실에서 잴 수 있는 INP 대리 지표: https://web.dev/articles/vitals
- Chrome Lighthouse, Charset declaration is missing or occurs too late in the HTML (1/2) — 헤더 charset, BOM, 또는 첫 1024바이트 안 <meta charset> 이면 통과. 심화 점검 유지보수 1점: https://developer.chrome.com/docs/lighthouse/best-practices/charset
- Chrome Lighthouse, Requests the geolocation / notification permission on page load (1/2) — 사용자 동작 없이 부르면 알림: https://developer.chrome.com/docs/lighthouse/best-practices/geolocation-on-start · https://developer.chrome.com/docs/lighthouse/best-practices/notification-on-start
- Chrome Lighthouse, Prevents users from pasting into input fields (1/1) — 입력칸마다 붙여넣기를 흉내 내 막히는지 봄: https://developer.chrome.com/docs/lighthouse/best-practices/paste-preventing-inputs
- Chrome Lighthouse, Displays images with incorrect aspect ratio (1/1) — 어긋남 2px 기준, object-fit 이 fill 인 그림만: https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio
- Chrome Lighthouse, Uses deprecated APIs (1/1) — 크롬이 콘솔에 남기는 없앨 예정 기능 경고를 모두 셈: https://developer.chrome.com/docs/lighthouse/best-practices/deprecations
- Chrome Lighthouse, Page prevented back/forward cache restoration (12/31) — 쪽을 연 뒤 다른 쪽으로 갔다 뒤로 와서 캐시를 못 쓴 까닭을 보고, 고칠 수 있는 것(Actionable)을 알림: https://developer.chrome.com/docs/lighthouse/performance/bf-cache
- Chrome DevTools, LCP request discovery (12/31) — LCP 가 그림이면 fetchpriority=high(그림이나 preload), 처음 문서에서 찾을 수 있을 것, loading=lazy 쓰지 않을 것: https://developer.chrome.com/docs/performance/insights/lcp-discovery
- Chrome Lighthouse, Serve images in modern formats (12/31) — BMP·JPEG·PNG 를 WebP 로 바꿔 보고, 8KiB 넘게 줄어드는 그림만 알림: https://developer.chrome.com/docs/lighthouse/performance/uses-webp-images
- Chrome Lighthouse, Properly size images (12/31) — 화면에 보이는 크기를 화소 밀도로 맞춰 견주고, 실제 크기보다 4KiB 넘게 작으면 걸림: https://developer.chrome.com/docs/lighthouse/performance/uses-responsive-images
- Chrome Lighthouse, Avoid an excessive DOM size (12/30) — body 아래 요소 800개 넘으면 경고, 1,400개 넘으면 오류. 요소가 많으면 불러오기·스타일·배치 계산·메모리가 늘어남: https://developer.chrome.com/docs/lighthouse/performance/dom-size
- web.dev, Lazy loading and LCP (12/30) — 첫 화면 그림을 lazy 로 불러오면 LCP 중간값이 13~15% 늦었음(WordPress A/B), LCP 요소가 loading="lazy" 면 경고하라고 권함: https://web.dev/articles/lcp-lazy-loading
- W3C, WCAG 2.2 — 2.5.8 눌림 영역(최소) AA 24×24 CSS 픽셀, 2.4.11 초점 가려지지 않음(최소) AA, 3.3.8 접근 가능한 인증(최소) AA: https://www.w3.org/TR/WCAG22/
- OWASP Secure Headers Project, 권장 값 — `X-Content-Type-Options: nosniff`, `X-Frame-Options: deny`, CSP `frame-ancestors 'none'`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`: https://secure-headers-project.owasp.org/best-practices/

- web.dev, Interaction to Next Paint — 클릭·탭·키 입력부터 다음 화면이 그려질 때까지. 좋음 200ms 이하, 개선 필요 500ms 이하. 상호작용 50번마다 가장 큰 것 하나는 뺌. 실험실에서도 잴 수 있지만 「무엇을 눌렀는지」에 따라 값이 달라짐. Event Timing 은 기본 104ms 미만을 안 알려 줘서 `durationThreshold: 16` 으로 낮춤: https://web.dev/articles/inp
- web.dev, Sign-in form best practices — 로그인 비밀번호 칸은 `autocomplete="current-password"`, 가입은 `new-password`, 이메일 칸은 `username` 으로 비밀번호 관리자가 채우게: https://web.dev/articles/sign-in-form-best-practices
- W3C, Understanding 3.3.8 Accessible Authentication (Minimum) — 사이트별 비밀번호를 외우는 것은 인지 기능 시험, 비밀번호 관리자·붙여넣기가 되면 통과, 막으면 다른 방법이 없는 한 실패: https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html
- W3C, Understanding 2.2.2 Pause, Stop, Hide — 저절로 시작해 5초 넘게 움직이고 다른 내용과 함께 보이면 멈추기·정지·숨기기가 있어야 함. 초점이 있을 때만 멈추는 것은 안 됨, 로딩 표시만 있는 화면은 예외: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- MDN, prefers-reduced-motion — 운영체제 「움직임 줄이기」(Windows 애니메이션 효과·macOS 동작 줄이기·Android 애니메이션 삭제)가 켜지면 움직임을 없애거나 줄이거나 바꾸라고 함: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- W3C, Understanding 1.4.10 Reflow — 세로로 읽는 내용은 폭 320 CSS px(1280px 를 400% 확대한 것)에서 두 방향 스크롤 없이 읽혀야 함. 표(칸 하나하나는 아님)·지도·그림·동영상·게임·도구 막대처럼 2차원 배치가 뜻에 필요한 부분은 예외, 그 옆의 제목·검색칸은 예외 아님: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
- W3C, Understanding 1.4.12 Text Spacing — 줄 높이 1.5배, 문단 뒤 2배, 자간 0.12배, 어간 0.16배로 바꿔도 내용·기능이 사라지면 안 됨(고정 상자에 잘림, 겹침, 펼칠 길 없는 말줄임): https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html
- W3C, Understanding 2.4.11 Focus Not Obscured (Minimum) — 초점이 간 것이 작성자가 만든 것(고정 머리말·쿠키 띠 등)에 **모두** 가리면 실패, 일부만 가리면 통과(모두 안 가리는 것은 AAA 2.4.12). 고치는 법: `scroll-padding`(C43): https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html

## v3.4 → v3.5 (12/27 저녁)

비밀번호 칸 검사를 더해 **v3.4 보다 엄격해요.**
- 처음 열었을 때 보이는 비밀번호 칸마다 실제로 붙여넣기 이벤트를 보내 막히는지(`preventDefault`) 보고, 칸이나 양식에 `autocomplete="off"` 가 있는지 봐요. 둘 중 하나라도 있으면 `accessible-auth` 심각 3.
- 이유: W3C 는 비밀번호를 외워 치게 만드는 것을 「인지 기능 시험」으로 보고, 비밀번호 관리자·붙여넣기를 막으면 다른 로그인 방법이 없는 한 실패라고 해요.
- API 키·토큰처럼 이 사이트에 로그인하는 칸이 아닌 설정값 칸(이름·라벨에 api·key·token·키·토큰)은 인증이 아니라서 빼요(개발 창구 앱 만들기의 「API 키」 칸).
- v3.8 부터(1/2) 붙여넣기 막기(1/1 밤)와 열자마자 권한 묻기 검사가 들어가요.
- v3.7 부터(1/1) 12/30~1/1 에 더한 검사(JS·CSS 압축, DOM 크기, 큰 그림, WebP, LCP 발견, 뒤로 가기 캐시, 없앨 예정 기능)가 모두 들어가요. 그 전 v3.6 기록과 견줄 때는 이 검사만큼 낮을 수 있어요. 없앨 예정 기능 검사를 못 돌린 화면은 「못 잼」으로 적고 깎지 않아요.
- v3.6 부터 「로그인·log in·sign in」 단추(폼 제출 단추·링크가 아닌 것, 최대 2개)를 눌러 열리는 로그인 창의 비밀번호 칸도 봐요. 누르는 동안 다른 쪽으로 넘어가는 이동과 GET 이 아닌 요청은 막아서 아무것도 보내지 않아요. 시험 쪽으로 단추로 여는 창의 붙여넣기 막힘은 잡고, `current-password` 창과 다른 쪽으로 넘어가는 로그인 단추는 안 잡는 것을 확인했어요. NPCC 「R&D 연구자 로그인」 창은 통과. 일부러 틀린 시험 쪽(붙여넣기 막기, 자동 채움 끄기)은 잡고 `autocomplete="current-password"` 쪽은 안 잡는 것을 확인했어요. NPCC 연구자 로그인 창은 손으로 열어 통과를 확인했어요.

## 등록한 스크립트만 실행되는 쪽(Strict CSP) 재기 (12/27 저녁)

- 접근성 검사 도구(axe)와 재기용 스타일(초점·글자 간격)은 쪽에 `<script>`·`<style>` 로 끼워 넣어서, 쪽 안 스크립트를 해시로만 허용하는 쪽에서는 막혀요. 그래서 **이 세 단계만** 쪽의 CSP 를 건너뛰고 재요(`page.setBypassCSP`). 성능·움직임·화면 점검(기능·콘솔 오류)·사용자 시험·심화(보안 정책) 점검은 실제 CSP 가 켜진 채로 돌아서, 정책 때문에 깨진 화면은 그대로 잡혀요.
- 검사 도구가 못 돌았을 때는 접근성을 0점이 아니라 **못 잼**으로 적고, 나머지 75점을 100점으로 환산해 총점 옆에 「(환산)」을 붙여요. DB(`score_runs.csv`)의 접근성 칸은 비워요.

## v3.3 → v3.4 (12/27 오후)

움직임 검사를 더해 **v3.3 보다 엄격해요.**
- 운영체제의 「움직임 줄이기」(`prefers-reduced-motion: reduce`)를 켠 채로 PC 폭에서 쪽을 열고 6초 기다린 뒤, 아직 도는 애니메이션 중 끝없이 또는 5초 넘게 도는 것을 셉니다. 위치·크기가 바뀌는 것(transform·left·top·margin·width·height·background-position 등)만 세고, 색·투명도만 바뀌는 것은 빼요. 48×48px 보다 작은 것(작은 로딩 표시)과 안 보이는 것도 빼요. 조작 단추 없이 저절로 도는 동영상·`<marquee>` 도 셉니다.
- 쪽 어디에 「멈춤·일시정지·정지·pause·stop」 단추가 있으면 감점하지 않아요(W3C 는 쪽 전체를 멈추는 단추 하나를 권함).
- 한계: 스크립트가 직접 위치를 바꾸는 움직임(setInterval 로 옮기는 슬라이드)은 못 봐요. 움직임 줄이기를 지키는 쪽은 통과하므로 2.2.2 의 근사예요.
- 일부러 틀린 시험 쪽(끝없이 옆으로 미는 띠)은 잡고, 멈춤 단추가 있는 쪽·움직임 줄이기에서 멈추는 쪽·투명도만 바뀌는 깜빡임·30px 로딩 표시는 안 잡는 것을 확인했어요.

## v3.2 → v3.3 (12/27)

320px 리플로와 글자 간격을 더해 **v3.2 보다 엄격해요.**
- 리플로: 폭 320·높이 640 에서 쪽 전체 가로 넘침(`scrollWidth > clientWidth`)이 있으면, 넘친 것 중 가장 바깥 것을 셉니다. 표·코드(pre·code)·그림(svg·canvas)·동영상·틀(iframe)·지도·도구 막대·grid·application 은 W3C 가 말한 「2차원 배치가 뜻에 필요한 것」이라 빼요. 스스로 가로로 굴러가는 상자 안의 것도 빼요(쪽 전체는 안 넘침).
- 글자 간격: 390px 폭에서 줄 높이 1.5배·문단 뒤 2배·자간 0.12em·어간 0.16em 을 `!important` 로 넣기 전·후를 견줘, 넘침 숨김(hidden·clip·줄 수 자르기) 상자에 **새로** 갇힌 글을 셉니다(원래 잘려 있던 것은 빼요).
- 일부러 틀린 시험 쪽(고정 폭 600px 상자, 높이에 꼭 맞춘 한 줄 제목)과 맞는 쪽(유연한 상자, 넓은 표·코드)으로 잡는지·안 잡는지 확인했어요.

## v3.1 → v3.2 (12/26)

단추를 실제로 눌러 INP 를 재고, Tab 으로 초점 가림·보임을 봐요. **v3.1 보다 엄격해서 점수가 같거나 내려가요.** 같은 판끼리만 견줘 주세요.
- 누르는 단추: `button`·`role=button`·`summary`·`aria-expanded` 중 보이고 꺼져 있지 않은 것. 양식 제출 단추와 보내기·결제·삭제·로그인·저장·질문하기·만들기 같은 이름은 누르지 않아요(`lib/interact.mjs` 의 `RISKY`). 누르는 동안 GET 이 아닌 요청과 다른 사이트로 가는 요청(그림·글꼴·스타일 빼고)은 막아서 아무것도 보내지 않아요. 쪽이 넘어가면 거기서 멈춰요.
- 초점 가림: 초점 간 것의 가운데와 네 귀퉁이를 `elementFromPoint` 로 찍어, 모두 다른 것에 덮였거나 화면 밖이면 가림으로 봐요. 재는 동안만 `scroll-behavior: smooth` 를 꺼요(화면이 늦게 따라와 화면 밖으로 잘못 세는 것을 막음).
- 초점 보임: 초점이 있을 때와 뗐을 때 테두리(outline)·그림자·배경·테두리 색·글자 색·밑줄이 하나도 안 바뀌면 안 보임으로 봐요.
- 결과는 `db/interact_runs.csv`(INP·누른 단추 수·Tab 으로 닿은 곳·가림·안 보임)에도 쌓아요.

## 측정 조건이 바뀐 이유(v3 → v3.1)

GitHub Actions 점검 컴퓨터에는 한글 기본 글꼴이 없어서, 쪽이 뜬 뒤 웹 글꼴이 늦게 들어오면 글자 폭이 바뀌며 화면이 밀렸어요(CLS). 실제 휴대폰에는 한글 기본 글꼴이 있어 이 밀림이 덜해요.
v3.1 은 한글 글꼴을 깔고 재요. 점수를 올리려는 것이 아니라 실제 휴대폰과 비슷한 조건으로 재려는 것이에요.
그래서 **v3 점수(60~90점)와 v3.1 점수는 바로 견줄 수 없어요.** 같은 판끼리만 견줘 주세요.
성능은 한 번 재면 회차마다 흔들려서, 다섯 번 재 항목마다(LCP·CLS·TBT 따로) 가운데 값을 써요(12/28 세 번→다섯 번). Lighthouse 문서: "The median Lighthouse score of 5 runs is twice as stable as 1 run." https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md

## 우리가 정한 것(근거 쪽에 없는 값)

- 성능 절반 구간(좋음 기준의 1.6배), TBT 기준 200ms(INP 좋음 값을 그대로 씀), 느린 4G·CPU 4배 값. INP 를 잴 때 누르는 단추 수(5개)와 Tab 횟수(40번), 초점 검사의 다섯 점.
- 실험실 값은 다섯 번 잰 가운데 값이에요. 실제 사용자 값(75번째 백분위)은 아니에요.
- 영역 안 비율(보안 14 + 헤더 6 등).

## 호스팅이 막는 항목

GitHub Pages 는 응답 헤더를 바꿀 수 없어서 권장 헤더 4가지(6점)와 HSTS 는 `<meta>` 로 고칠 수 없어요.
`frame-ancestors` 는 `<meta>` CSP 로는 안 되고 헤더로만 돼요. 이 감점은 실제 부족한 것이라 남겨 두고,
고치려면 헤더를 넣을 수 있는 앞단(예: 헤더 설정이 되는 호스팅이나 CDN)을 두는 길이 있어요.

시험: `node --test claude-qa/tests/score_v3.test.mjs`
