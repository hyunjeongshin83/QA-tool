# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-29T12:19Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 147ms | 72KB | 59KB |
| T02 개발 창구 앱 만들기 | 196 | 100 | 96 | 37 | 30 | 14 | 15 | 63ms | 17KB | 193KB |
| T03 개발 창구 질문하기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 26ms | 41KB | 59KB |
| T04 개발 창구 세팅 등록 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 94ms | 45KB | 59KB |
| T05 개발 창구 설문 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 72ms | 36KB | 59KB |
| T06 개발 창구 C04 강의 | 199 | 100 | 99 | 40 | 30 | 14 | 15 | 38ms | 52KB | 59KB |
| T07 MedIT 홈페이지 | 198 | 100 | 98 | 40 | 28 | 15 | 15 | 19ms | 273KB | 221KB |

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
