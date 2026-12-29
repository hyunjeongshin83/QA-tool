# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-29T12:39Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 228ms | 72KB | 59KB |
| T02 개발 창구 앱 만들기 | 196 | 100 | 96 | 37 | 30 | 14 | 15 | 147ms | 17KB | 193KB |
| T03 개발 창구 질문하기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 149ms | 41KB | 59KB |
| T04 개발 창구 세팅 등록 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 76ms | 45KB | 59KB |
| T05 개발 창구 설문 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 76ms | 36KB | 59KB |
| T06 개발 창구 C04 강의 | 199 | 100 | 99 | 40 | 30 | 14 | 15 | 78ms | 52KB | 59KB |
| T07 MedIT 홈페이지 | 198 | 100 | 98 | 40 | 28 | 15 | 15 | 88ms | 273KB | 221KB |
| T08 금연노트 앱 | 195 | 100 | 95 | 38 | 28 | 14 | 15 | 4ms | 216KB | 129KB |
| T09 금주노트 앱 | 196 | 100 | 96 | 38 | 29 | 14 | 15 | 139ms | 176KB | 81KB |
| T10 금주노트 안내 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 80ms | 9KB | 0KB |
| T11 NPCC 연구 허브 | 187 | 100 | 87 | 38 | 24 | 14 | 11 | 3ms | 699KB | 0KB |
| T12 츄구미 자사몰 | 162 | 85 | 77 | 26 | 24 | 14 | 13 | 16ms | 546KB | 261KB |

## 세부

### T01 개발 창구 첫 화면
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T02 개발 창구 앱 만들기
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- CSP script-src 가 'unsafe-eval' 을 허용해요 −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 2곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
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
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 1곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T07 MedIT 홈페이지
- HTML 이 273KB 예요(권장 200KB 이하) −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage
- (참고) 밖 데이터 저장소: Supabase

### T08 금연노트 앱
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- HTML 이 216KB 예요(권장 200KB 이하) −1
- Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 5곳·IndexedDB 1곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T09 금주노트 앱
- CSP script-src 가 'unsafe-inline' 을 허용해요 — 쪽 안 스크립트는 해시('sha256-…')로 −2
- Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 8곳·IndexedDB 1곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, indexedDB
- (참고) 밖 데이터 저장소: Google Apps Script

### T10 금주노트 안내
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)

### T11 NPCC 연구 허브
- CSP script-src 가 'unsafe-eval' 을 허용해요 −1
- 보안 정책(meta CSP) 앞에 있어 정책 밖에서 도는 것 1개(쪽 안 스크립트) — meta 정책을 <head> 맨 앞(charset 다음)으로 −1
- HTML 이 699KB 예요(권장 200KB 이하) −5
- Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 1곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- 쪽 안 누르기 동작 속성(onclick 등) 117개가 보안 정책에 막혀 새 브라우저 콘솔에 오류로 나와요 — addEventListener 로 옮기거나 <template> 안에 −2
- 쪽 안에 직접 쓴 스크립트가 456KB 예요 — 나눠 두면 고치기 쉬워요 −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T12 츄구미 자사몰
- 콘텐츠 보안 정책(CSP)이 없어요 — 헤더를 못 바꾸면 <meta http-equiv> 로 −6
- 리퍼러 정책이 없어요 — <meta name="referrer" content="strict-origin-when-cross-origin"> −3
- HSTS 헤더가 없어요(호스팅 설정) −3
- 밖에서 부르는 스크립트 1개에 무결성(SRI) 표시가 없어요 −2
- HTML 이 546KB 예요(권장 200KB 이하) −5
- Google Fonts 를 쓰는데 fonts.gstatic.com 미리 열기가 없어요 — <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> −1
- 기록을 브라우저에만 두는데(JSON 기록 쓰기 11곳·IndexedDB 0곳) navigator.storage.persist() 를 부르지 않아 저장 공간이 모자라면 통째로 지워질 수 있어요 — 첫 기록을 저장한 뒤 부르기(파이어폭스는 묻는 창이 떠요) −1
- 판이 고정 안 된 밖 파일 1개(@latest 등) −2
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage
- (참고) 밖 데이터 저장소: Supabase
