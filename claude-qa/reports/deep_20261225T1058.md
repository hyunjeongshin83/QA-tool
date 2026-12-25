# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-25T10:58Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 209ms | 71KB | 47KB |
| T02 개발 창구 앱 만들기 | 197 | 100 | 97 | 40 | 29 | 15 | 13 | 100ms | 210KB | 0KB |
| T03 개발 창구 질문하기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 107ms | 40KB | 47KB |
| T04 개발 창구 세팅 등록 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 85ms | 44KB | 47KB |
| T05 개발 창구 설문 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 131ms | 35KB | 47KB |
| T06 개발 창구 C04 강의 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 168ms | 50KB | 47KB |
| T07 MedIT 홈페이지 | 197 | 100 | 97 | 40 | 27 | 15 | 15 | 102ms | 349KB | 472KB |
| T08 금연노트 앱 | 188 | 100 | 88 | 31 | 29 | 15 | 13 | 9ms | 211KB | 128KB |
| T09 금주노트 앱 | 181 | 92 | 89 | 31 | 30 | 15 | 13 | 8ms | 165KB | 72KB |
| T10 금주노트 안내 | 183 | 92 | 91 | 31 | 30 | 15 | 15 | 10ms | 8KB | 0KB |
| T11 NPCC 연구 허브 | 172 | 90 | 82 | 31 | 25 | 15 | 11 | 10ms | 2594KB | 0KB |
| T12 츄구미 자사몰 | 164 | 85 | 79 | 26 | 25 | 15 | 13 | 31ms | 546KB | 261KB |

## 세부

### T01 개발 창구 첫 화면
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T02 개발 창구 앱 만들기
- HTML 이 210KB 예요(권장 200KB 이하) −1
- 쪽 안에 직접 쓴 스크립트가 158KB 예요 — 나눠 두면 고치기 쉬워요 −2
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage, indexedDB
- (참고) 밖 데이터 저장소: Firebase

### T03 개발 창구 질문하기
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T04 개발 창구 세팅 등록
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T05 개발 창구 설문
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T06 개발 창구 C04 강의
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T07 MedIT 홈페이지
- HTML 이 349KB 예요(권장 200KB 이하) −3
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage
- (참고) 밖 데이터 저장소: Supabase
- (참고) console.log 가 남아 있어요(감점 없음)

### T08 금연노트 앱
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- HTML 이 211KB 예요(권장 200KB 이하) −1
- 판이 고정 안 된 밖 파일 1개(@latest 등) −2
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T09 금주노트 앱
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- 판이 고정 안 된 밖 파일 1개(@latest 등) −2
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T10 금주노트 안내
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)

### T11 NPCC 연구 허브
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- HTML 이 2594KB 예요(권장 200KB 이하) −5
- 판이 고정 안 된 밖 파일 1개(@latest 등) −2
- 쪽 안에 직접 쓴 스크립트가 1755KB 예요 — 나눠 두면 고치기 쉬워요 −2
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
