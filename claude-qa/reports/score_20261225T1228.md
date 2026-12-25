# 통합 100점 기준 v3.1 · 2026-12-25T12:28Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재서 v3 점수와 바로 견줄 수 없어요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | **88** | 25 | 15 | 14 | 14 | 10 | 5 | 5 | 0.7초 | 0.01 | 1613ms |
| T02 개발 창구 앱 만들기 | **93** | 25 | 15 | 20 | 14 | 9.7 | 5 | 4.3 | 0.7초 | 0.03 | 20ms |
| T03 개발 창구 질문하기 | **88** | 25 | 15 | 14 | 14 | 10 | 5 | 5 | 0.5초 | 0.01 | 814ms |
| T04 개발 창구 세팅 등록 | **88** | 25 | 15 | 14 | 14 | 10 | 5 | 5 | 0.5초 | 0.01 | 1231ms |
| T05 개발 창구 설문 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 116ms |
| T06 개발 창구 C04 강의 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 157ms |
| T07 MedIT 홈페이지 | **83** | 25 | 15 | 10 | 14 | 9 | 5 | 5 | 2.8초 | 0.00 | 706ms |
| T08 금연노트 앱 | **87** | 25 | 15 | 17 | 10.9 | 9.7 | 5 | 4.3 | 1.1초 | 0.10 | 0ms |
| T09 금주노트 앱 | **90** | 25 | 15 | 20 | 10.9 | 10 | 5 | 4.3 | 0.9초 | 0.04 | 0ms |
| T10 금주노트 안내 | **91** | 25 | 15 | 20 | 10.9 | 10 | 5 | 5 | 0.9초 | 0.04 | 0ms |
| T11 NPCC 연구 허브 | **78** | 25 | 13.5 | 12 | 10.9 | 8.3 | 5 | 3.7 | 4.9초 | 0.00 | 0ms |
| T12 츄구미 자사몰 | **60** | 17 | 12.8 | 3 | 9.1 | 8.3 | 5 | 4.3 | 7.0초 | 0.22 | 240ms |

## 감점 이유(큰 것부터)

### T01 개발 창구 첫 화면 — 88점
- [성능] TBT 1613ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T02 개발 창구 앱 만들기 — 93점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [유지보수] 쪽 안에 직접 쓴 스크립트가 158KB 예요 — 나눠 두면 고치기 쉬워요 −0.7
- [네트워크] HTML 이 210KB 예요(권장 200KB 이하) −0.3

### T03 개발 창구 질문하기 — 88점
- [성능] TBT 814ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T04 개발 창구 세팅 등록 — 88점
- [성능] TBT 1231ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T05 개발 창구 설문 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T06 개발 창구 C04 강의 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T07 MedIT 홈페이지 — 83점
- [성능] TBT 706ms (좋음 200ms 이하) −6
- [성능] LCP 2.8초 (좋음 2.5초 이하) −4
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [네트워크] HTML 이 349KB 예요(권장 200KB 이하) −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T08 금연노트 앱 — 87점
- [성능] CLS 0.10 (좋음 0.10 이하) −3
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [유지보수] 판이 고정 안 된 밖 파일 1개(@latest 등) −0.7
- [네트워크] HTML 이 211KB 예요(권장 200KB 이하) −0.3

### T09 금주노트 앱 — 90점
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [유지보수] 판이 고정 안 된 밖 파일 1개(@latest 등) −0.7

### T10 금주노트 안내 — 91점
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T11 NPCC 연구 허브 — 78점
- [성능] LCP 4.9초 (좋음 2.5초 이하) −8
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [네트워크] HTML 이 2594KB 예요(권장 200KB 이하) −1.7
- [화면 쓰임새] 화면 점검 90점: 작은 터치 6 −1.5
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [유지보수] 판이 고정 안 된 밖 파일 1개(@latest 등) −0.7
- [유지보수] 쪽 안에 직접 쓴 스크립트가 1755KB 예요 — 나눠 두면 고치기 쉬워요 −0.7

### T12 츄구미 자사몰 — 60점
- [성능] LCP 7.0초 (좋음 2.5초 이하) −8
- [성능] CLS 0.22 (좋음 0.10 이하) −6
- [접근성] aria-required-children(critical) 1곳 −5
- [접근성] target-size(serious) 2곳 −3
- [성능] TBT 240ms (좋음 200ms 이하) −3
- [화면 쓰임새] 화면 점검 85점: 작은 글씨 78, 동의 칸 없는 양식 1 −2.2
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [네트워크] HTML 이 546KB 예요(권장 200KB 이하) −1.7
- [보안] 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −1
- [보안] HSTS 헤더가 없어요(호스팅 설정) −1
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [보안] 밖에서 부르는 스크립트 1개에 무결성(SRI) 표시가 없어요 −0.7
- [유지보수] 판이 고정 안 된 밖 파일 1개(@latest 등) −0.7
