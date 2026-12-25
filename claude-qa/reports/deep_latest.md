# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-25T15:51Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T08 금연노트 앱 | 199 | 100 | 99 | 40 | 29 | 15 | 15 | 119ms | 214KB | 128KB |
| T09 금주노트 앱 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 15ms | 175KB | 81KB |
| T10 금주노트 안내 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 15ms | 9KB | 0KB |
| T11 NPCC 연구 허브 | 172 | 90 | 82 | 31 | 25 | 15 | 11 | 105ms | 2594KB | 0KB |
| T12 츄구미 자사몰 | 164 | 85 | 79 | 26 | 25 | 15 | 13 | 71ms | 546KB | 261KB |

## 세부

### T08 금연노트 앱
- HTML 이 214KB 예요(권장 200KB 이하) −1
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T09 금주노트 앱
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T10 금주노트 안내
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
