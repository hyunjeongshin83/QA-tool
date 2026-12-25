# 통합 100점 기준 v3.1 · 2026-12-25T16:38Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재서 v3 점수와 바로 견줄 수 없어요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T02 개발 창구 앱 만들기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 1.1초 | 0.04 | 12ms |
| T07 MedIT 홈페이지 | **79** | 25 | 15 | 6 | 14 | 9.3 | 5 | 5 | 4.5초 | 0.00 | 414ms |

## 감점 이유(큰 것부터)

### T02 개발 창구 앱 만들기 — 94점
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
- [성능] TBT 414ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 271KB 예요(권장 200KB 이하) −0.7
