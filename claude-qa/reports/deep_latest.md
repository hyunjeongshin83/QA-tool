# 심화 점검(보안·네트워크·저장소·유지보수) 2027-01-02T12:26Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 184ms | 74KB | 62KB |
| T02 개발 창구 앱 만들기 | 197 | 100 | 97 | 37 | 30 | 15 | 15 | 101ms | 18KB | 203KB |
| T03 개발 창구 질문하기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 118ms | 41KB | 62KB |
| T04 개발 창구 세팅 등록 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 82ms | 47KB | 62KB |
| T05 개발 창구 설문 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 95ms | 36KB | 62KB |
| T06 개발 창구 C04 강의 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 118ms | 52KB | 62KB |
| T07 MedIT 홈페이지 | 198 | 100 | 98 | 40 | 28 | 15 | 15 | 61ms | 276KB | 224KB |
| T08 금연노트 앱 | 191 | 96 | 95 | 38 | 28 | 14 | 15 | 17ms | 230KB | 170KB |
| T09 금주노트 앱 | 198 | 100 | 98 | 38 | 30 | 15 | 15 | 108ms | 190KB | 125KB |
| T10 금주노트 안내 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 44ms | 9KB | 1KB |
| T11 NPCC 연구 허브 | 192 | 100 | 92 | 39 | 25 | 15 | 13 | 17ms | 700KB | 0KB |
| T12 츄구미 자사몰 | 190 | 100 | 90 | 31 | 30 | 14 | 15 | 156ms | 84KB | 312KB |

## 세부

### T01 개발 창구 첫 화면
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
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T04 개발 창구 세팅 등록
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T05 개발 창구 설문
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T06 개발 창구 C04 강의
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T07 MedIT 홈페이지
- HTML 이 276KB 예요(권장 200KB 이하) −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage
- (참고) 밖 데이터 저장소: Supabase

### T08 금연노트 앱
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- HTML 이 230KB 예요(권장 200KB 이하) −1
- Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 5곳·IndexedDB 1곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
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
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage

### T11 NPCC 연구 허브
- CSP script-src 가 'unsafe-eval' 을 허용해요 −1
- HTML 이 700KB 예요(권장 200KB 이하) −5
- 쪽 안에 직접 쓴 스크립트가 457KB 예요 — 나눠 두면 고치기 쉬워요 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T12 츄구미 자사몰
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- HSTS 헤더가 없어요(호스팅 설정) −3
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 11곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage
- (참고) 밖 데이터 저장소: Supabase
