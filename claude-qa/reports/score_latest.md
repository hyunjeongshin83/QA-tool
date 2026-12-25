# 통합 100점 기준 v3.1 · 2026-12-25T16:23Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재서 v3 점수와 바로 견줄 수 없어요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.6초 | 0.01 | 148ms |
| T02 개발 창구 앱 만들기 | **88** | 25 | 15 | 14 | 14 | 10 | 5 | 5 | 1.5초 | 0.18 | 0ms |
| T03 개발 창구 질문하기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 0ms |
| T04 개발 창구 세팅 등록 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.01 | 115ms |
| T05 개발 창구 설문 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 68ms |
| T06 개발 창구 C04 강의 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 30ms |
| T07 MedIT 홈페이지 | **82** | 25 | 15 | 9 | 14 | 9.3 | 5 | 5 | 4.2초 | 0.00 | 234ms |
| T08 금연노트 앱 | **90** | 25 | 15 | 16 | 14 | 9.7 | 5 | 5 | 3.4초 | 0.01 | 0ms |
| T09 금주노트 앱 | **90** | 25 | 15 | 16 | 14 | 10 | 5 | 5 | 2.6초 | 0.01 | 0ms |
| T10 금주노트 안내 | **90** | 25 | 15 | 16 | 14 | 10 | 5 | 5 | 2.6초 | 0.01 | 0ms |
| T11 NPCC 연구 허브 | **78** | 25 | 13.5 | 12 | 10.9 | 8.3 | 5 | 3.7 | 4.8초 | 0.00 | 0ms |
| T12 츄구미 자사몰 | **63** | 17 | 12.8 | 6 | 9.1 | 8.3 | 5 | 4.3 | 7.0초 | 0.22 | 128ms |

## 감점 이유(큰 것부터)

### T01 개발 창구 첫 화면 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T02 개발 창구 앱 만들기 — 88점
- [성능] CLS 0.18 (좋음 0.10 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T03 개발 창구 질문하기 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T04 개발 창구 세팅 등록 — 94점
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

### T07 MedIT 홈페이지 — 82점
- [성능] LCP 4.2초 (좋음 2.5초 이하) −8
- [성능] TBT 234ms (좋음 200ms 이하) −3
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 271KB 예요(권장 200KB 이하) −0.7

### T08 금연노트 앱 — 90점
- [성능] LCP 3.4초 (좋음 2.5초 이하) −4
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 214KB 예요(권장 200KB 이하) −0.3

### T09 금주노트 앱 — 90점
- [성능] LCP 2.6초 (좋음 2.5초 이하) −4
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T10 금주노트 안내 — 90점
- [성능] LCP 2.6초 (좋음 2.5초 이하) −4
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T11 NPCC 연구 허브 — 78점
- [성능] LCP 4.8초 (좋음 2.5초 이하) −8
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T12 츄구미 자사몰 — 63점
- [성능] LCP 7.0초 (좋음 2.5초 이하) −8
- [성능] CLS 0.22 (좋음 0.10 이하) −6
- [접근성] aria-required-children(critical) 1곳 −5
- [접근성] target-size(serious) 2곳 −3
- [화면 쓰임새] 화면 점검 85점: 작은 글씨 78, 동의 칸 없는 양식 1 −2.2
- [보안] 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −2.1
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

### T07 MedIT 홈페이지 — 79점
- [성능] LCP 4.5초 (좋음 2.5초 이하) −8
- [성능] TBT 436ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 271KB 예요(권장 200KB 이하) −0.7
