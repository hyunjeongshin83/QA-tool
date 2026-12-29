# 통합 100점 기준 v3.6 · 2026-12-29T13:00Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재요. v3.2부터 단추를 실제로 눌러 INP 를 재고 Tab 으로 초점을 보며, v3.3부터 320px 리플로·글자 간격, v3.4부터 움직임 줄이기 설정에서도 멈추지 않는 움직임(2.2.2), v3.5부터 비밀번호 칸 붙여넣기·자동 채움(3.3.8)(v3.6부터 단추로 여는 로그인 창까지)도 봐서 앞 판보다 엄격해요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT | INP |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | **92** | 25 | 15 | 18 | 14 | 10 | 5 | 5 | 0.6초 | 0.01 | 258ms | 96ms |
| T02 개발 창구 앱 만들기 | **93** | 25 | 15 | 20 | 13 | 10 | 4.7 | 5 | 1.6초 | 0.04 | 3ms | 40ms |
| T03 개발 창구 질문하기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 0ms | — |
| T04 개발 창구 세팅 등록 | **92** | 25 | 15 | 18 | 14 | 10 | 5 | 5 | 0.5초 | 0.01 | 203ms | 48ms |
| T05 개발 창구 설문 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 0ms | 40ms |
| T06 개발 창구 C04 강의 | **94** | 25 | 15 | 20 | 14 | 10 | 4.7 | 5 | 0.5초 | 0.00 | 62ms | 56ms |
| T07 MedIT 홈페이지 | **90** | 25 | 15 | 17 | 14 | 9.3 | 5 | 5 | 0.3초 | 0.00 | 410ms | 120ms |
| T08 금연노트 앱 | **92** | 25 | 15 | 20 | 13.3 | 9.3 | 4.7 | 5 | 0.3초 | 0.06 | 1ms | 80ms |
| T09 금주노트 앱 | **93** | 25 | 15 | 20 | 13.3 | 9.7 | 4.7 | 5 | 0.3초 | 0.01 | 0ms | 72ms |
| T10 금주노트 안내 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.3초 | 0.01 | 1ms | 72ms |
| T11 NPCC 연구 허브 | **90** | 25 | 15 | 20 | 13.3 | 8 | 4.7 | 3.7 | 2.4초 | 0.00 | 0ms | 32ms |
| T12 츄구미 자사몰 | **54** | 11 | 12.8 | 4 | 9.1 | 8 | 4.7 | 4.3 | 7.0초 | 0.22 | 275ms | 128ms |

## 감점 이유(큰 것부터)

### T01 개발 창구 첫 화면 — 92점
- [성능] TBT 258ms (좋음 200ms 이하) −2
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- (참고) INP 를 재려고 누른 단추: 자세히 보기: 업무 자동화 따라 해 보기 · 복사 · 복사 · 복사 · 복사

### T02 개발 창구 앱 만들기 — 93점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [보안] CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −0.7
- [보안] CSP script-src 가 'unsafe-eval' 을 허용해요 −0.4
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 2곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 결과 화면 ↑ · AI·키 바꾸기 · DB 붙이기 · 게시하기 · 사진 넣기

### T03 개발 창구 질문하기 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- (참고) INP 를 재려고 누른 단추: 없음(누를 만한 단추를 못 찾음 → TBT 로 대신)

### T04 개발 창구 세팅 등록 — 92점
- [성능] TBT 203ms (좋음 200ms 이하) −2
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- (참고) INP 를 재려고 누른 단추: 한 줄 복사 · 답 복사하기

### T05 개발 창구 설문 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- (참고) INP 를 재려고 누른 단추: 답 복사하기

### T06 개발 창구 C04 강의 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 1곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 자세히 보기: 4시간 시간표 · 자세히 보기: 비결: 고치는 고리를 여러 번 돌기 · 자세히 보기: 원리: 명령 → LLM → 코드 · 자세히 보기: 내 에이전트에 강의 규칙 심기 · 설정 프롬프트 복사

### T07 MedIT 홈페이지 — 90점
- [성능] TBT 410ms (좋음 200ms 이하) −3
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 273KB 예요(권장 200KB 이하) −0.7
- (참고) INP 를 재려고 누른 단추: 메뉴 열기 · 자세히 보기· Details: 환자분께 · 자세히 보기· Details: 약사님께 · 자세히 보기· Details: 파트너님께 · 자세히 보기· Details: MedIT은 이렇게 작동합니다

### T08 금연노트 앱 — 92점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [보안] CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −0.7
- [네트워크] HTML 이 216KB 예요(권장 200KB 이하) −0.3
- [네트워크] Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −0.3
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 5곳·IndexedDB 1곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 시작하기 · 시작 · 메인 · 기록 · 통계

### T09 금주노트 앱 — 93점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [보안] CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −0.7
- [네트워크] Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −0.3
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 8곳·IndexedDB 1곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 시작하기 · 시작 · 메인 · 기록 · 통계

### T10 금주노트 안내 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- (참고) INP 를 재려고 누른 단추: 시작하기 · 시작 · 메인 · 기록 · 통계

### T11 NPCC 연구 허브 — 90점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [네트워크] HTML 이 699KB 예요(권장 200KB 이하) −1.7
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [유지보수] 쪽 안 누르기 동작 속성(onclick 등) 117개가 보안 정책에 막혀 새 브라우저 콘솔에 오류로 나와요 — addEventListener 로 옮기거나 <template> 안에 −0.7
- [유지보수] 쪽 안에 직접 쓴 스크립트가 456KB 예요 — 나눠 두면 고치기 쉬워요 −0.7
- [보안] CSP script-src 가 'unsafe-eval' 을 허용해요 −0.4
- [보안] 보안 정책(meta CSP) 앞에 있어 정책 밖에서 도는 것 1개(쪽 안 스크립트) — meta 정책을 <head> 맨 앞(charset 다음)으로 −0.4
- [네트워크] Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −0.3
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 1곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 숙명여자대학교 독극성물질연구센터 · PC(브라우저) 버전으로 보기

### T12 츄구미 자사몰 — 54점
- [성능] LCP 7.0초 (좋음 2.5초 이하) −8
- [성능] CLS 0.22 (좋음 0.10 이하) −6
- [접근성] aria-required-children(critical) 1곳 −5
- [접근성] target-size(serious) 2곳 −3
- [접근성] focus-not-obscured(serious) 12곳: 메뉴 닫기(화면 밖) · LOGIN(화면 밖) · JOIN US(화면 밖) −3
- [접근성] text-spacing(serious) 2곳: 오아시스마켓 트래블잇 상품평 · 네이버 스마트스토어 듀잇 리뷰 −3
- [화면 쓰임새] 화면 점검 85점: 작은 글씨 78, 동의 칸 없는 양식 1 −2.2
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [성능] TBT 275ms (좋음 200ms 이하) −2
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [네트워크] HTML 이 546KB 예요(권장 200KB 이하) −1.7
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] HSTS 헤더가 없어요(호스팅 설정) −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [보안] 밖에서 부르는 스크립트 1개에 무결성(SRI) 표시가 없어요 −0.7
- [유지보수] 판이 고정 안 된 밖 파일 1개(@latest 등) −0.7
- [네트워크] Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −0.3
- [저장소] 기록을 브라우저에만 두는데(JSON 기록 쓰기 11곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −0.3
- (참고) INP 를 재려고 누른 단추: 메뉴 열기 · 1번 배너 · 2번 배너 · 3번 배너
