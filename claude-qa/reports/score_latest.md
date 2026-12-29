# 통합 100점 기준 v3.6 · 2026-12-29T12:30Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재요. v3.2부터 단추를 실제로 눌러 INP 를 재고 Tab 으로 초점을 보며, v3.3부터 320px 리플로·글자 간격, v3.4부터 움직임 줄이기 설정에서도 멈추지 않는 움직임(2.2.2), v3.5부터 비밀번호 칸 붙여넣기·자동 채움(3.3.8)(v3.6부터 단추로 여는 로그인 창까지)도 봐서 앞 판보다 엄격해요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT | INP |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | **92** | 25 | 15 | 18 | 14 | 10 | 5 | 5 | 0.6초 | 0.01 | 260ms | 48ms |
| T02 개발 창구 앱 만들기 | **93** | 25 | 15 | 20 | 13 | 10 | 4.7 | 5 | 1.5초 | 0.04 | 2ms | 40ms |
| T03 개발 창구 질문하기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.6초 | 0.00 | 0ms | — |
| T04 개발 창구 세팅 등록 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.6초 | 0.01 | 196ms | 40ms |
| T05 개발 창구 설문 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 0ms | 40ms |
| T06 개발 창구 C04 강의 | **94** | 25 | 15 | 20 | 14 | 10 | 4.7 | 5 | 0.5초 | 0.00 | 62ms | 56ms |
| T07 MedIT 홈페이지 | **90** | 25 | 15 | 17 | 14 | 9.3 | 5 | 5 | 0.3초 | 0.00 | 422ms | 120ms |

## 감점 이유(큰 것부터)

### T01 개발 창구 첫 화면 — 92점
- [성능] TBT 260ms (좋음 200ms 이하) −2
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

### T04 개발 창구 세팅 등록 — 94점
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
- [성능] TBT 422ms (좋음 200ms 이하) −3
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 273KB 예요(권장 200KB 이하) −0.7
- (참고) INP 를 재려고 누른 단추: 메뉴 열기 · 자세히 보기· Details: 환자분께 · 자세히 보기· Details: 약사님께 · 자세히 보기· Details: 파트너님께 · 자세히 보기· Details: MedIT은 이렇게 작동합니다
