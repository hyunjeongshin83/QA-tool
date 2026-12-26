# 통합 100점 기준 v3.1 · 2026-12-26T05:23Z

기준과 근거: `claude-qa/SCORE-V3.md`. 성능은 휴대폰 폭·CPU 4배 느리게·느린 4G 가정에서 세 번 잰 가운데 값이에요(실험실 값). v3.1부터 한글 글꼴을 깐 점검 컴퓨터에서 재서 v3 점수와 바로 견줄 수 없어요.

| 화면 | 총점/100 | 접근성/25 | 화면 쓰임새/15 | 성능/20 | 보안/20 | 네트워크/10 | 저장소/5 | 유지보수/5 | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | **91** | 25 | 15 | 17 | 14 | 10 | 5 | 5 | 0.7초 | 0.01 | 304ms |
| T02 개발 창구 앱 만들기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 1.6초 | 0.04 | 8ms |
| T03 개발 창구 질문하기 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.6초 | 0.00 | 0ms |
| T04 개발 창구 세팅 등록 | **91** | 25 | 15 | 17 | 14 | 10 | 5 | 5 | 0.6초 | 0.01 | 233ms |
| T05 개발 창구 설문 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 0ms |
| T06 개발 창구 C04 강의 | **94** | 25 | 15 | 20 | 14 | 10 | 5 | 5 | 0.5초 | 0.00 | 91ms |
| T07 MedIT 홈페이지 | **87** | 25 | 15 | 14 | 14 | 9.3 | 5 | 5 | 0.3초 | 0.00 | 548ms |

## 감점 이유(큰 것부터)

### T01 개발 창구 첫 화면 — 91점
- [성능] TBT 304ms (좋음 200ms 이하) −3
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T02 개발 창구 앱 만들기 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T03 개발 창구 질문하기 — 94점
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1

### T04 개발 창구 세팅 등록 — 91점
- [성능] TBT 233ms (좋음 200ms 이하) −3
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

### T07 MedIT 홈페이지 — 87점
- [성능] TBT 548ms (좋음 200ms 이하) −6
- [보안] X-Content-Type-Options: nosniff 헤더 없음 −2
- [보안] 다른 사이트 틀에 넣기 막기(frame-ancestors 또는 X-Frame-Options) 헤더 없음 −2
- [보안] Permissions-Policy 헤더 없음 −1
- [보안] Cross-Origin-Opener-Policy 헤더 없음 −1
- [네트워크] HTML 이 271KB 예요(권장 200KB 이하) −0.7
