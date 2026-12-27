# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-27T05:34Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 180ms | 72KB | 59KB |
| T02 개발 창구 앱 만들기 | 197 | 100 | 97 | 37 | 30 | 15 | 15 | 79ms | 17KB | 193KB |
| T03 개발 창구 질문하기 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 52ms | 41KB | 59KB |
| T04 개발 창구 세팅 등록 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 114ms | 45KB | 59KB |
| T05 개발 창구 설문 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 34ms | 36KB | 59KB |
| T06 개발 창구 C04 강의 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 96ms | 51KB | 59KB |
| T07 MedIT 홈페이지 | 196 | 100 | 96 | 38 | 28 | 15 | 15 | 4ms | 271KB | 221KB |
| T08 금연노트 앱 | 197 | 100 | 97 | 38 | 29 | 15 | 15 | 4ms | 215KB | 128KB |
| T09 금주노트 앱 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 3ms | 176KB | 81KB |
| T10 금주노트 안내 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 3ms | 9KB | 0KB |
| T11 NPCC 연구 허브 | 190 | 100 | 90 | 37 | 25 | 15 | 13 | 3ms | 567KB | 0KB |
| T12 츄구미 자사몰 | 164 | 85 | 79 | 26 | 25 | 15 | 13 | 36ms | 546KB | 261KB |

## 세부

### T01 개발 창구 첫 화면
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T02 개발 창구 앱 만들기
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- CSP script-src 가 'unsafe-eval' 을 허용해요 −1
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage, indexedDB
- (참고) 밖 데이터 저장소: Firebase

### T03 개발 창구 질문하기
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T04 개발 창구 세팅 등록
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T05 개발 창구 설문
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T06 개발 창구 C04 강의
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T07 MedIT 홈페이지
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- HTML 이 271KB 예요(권장 200KB 이하) −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage
- (참고) 밖 데이터 저장소: Supabase

### T08 금연노트 앱
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- HTML 이 215KB 예요(권장 200KB 이하) −1
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T09 금주노트 앱
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T10 금주노트 안내
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)

### T11 NPCC 연구 허브
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- CSP script-src 가 'unsafe-eval' 을 허용해요 −1
- HTML 이 567KB 예요(권장 200KB 이하) −5
- 쪽 안에 직접 쓴 스크립트가 371KB 예요 — 나눠 두면 고치기 쉬워요 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T12 츄구미 자사몰
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- HSTS 헤더가 없어요(호스팅 설정) −3
- 밖에서 부르는 스크립트 1개에 무결성(SRI) 표시가 없어요 −2
- HTML 이 546KB 예요(권장 200KB 이하) −5
- 판이 고정 안 된 밖 파일 1개(@latest 등) −2
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage
- (참고) 밖 데이터 저장소: Supabase
