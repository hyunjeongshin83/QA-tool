# 심화 점검(보안·네트워크·저장소·유지보수) 2026-12-26T12:19Z

기준과 근거는 `claude-qa/DEEP-SCAN.md`. 화면 점검 100점 + 심화 100점 = 200점 기준. 비밀값 후보는 종류만 적어요.

| 화면 | 200점 기준 | 화면 점검 | 심화 | 보안/40 | 네트워크/30 | 저장소/15 | 유지보수/15 | 첫 응답 | HTML | JS·CSS |
|---|---|---|---|---|---|---|---|---|---|---|
| T01 개발 창구 첫 화면 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 143ms | 72KB | 59KB |
| T02 개발 창구 앱 만들기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 89ms | 17KB | 193KB |
| T03 개발 창구 질문하기 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 94ms | 41KB | 59KB |
| T04 개발 창구 세팅 등록 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 94ms | 45KB | 59KB |
| T05 개발 창구 설문 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 83ms | 36KB | 59KB |
| T06 개발 창구 C04 강의 | 200 | 100 | 100 | 40 | 30 | 15 | 15 | 88ms | 51KB | 59KB |
| T07 MedIT 홈페이지 | 198 | 100 | 98 | 40 | 28 | 15 | 15 | 107ms | 271KB | 221KB |

## 세부

### T01 개발 창구 첫 화면
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage, sessionStorage

### T02 개발 창구 앱 만들기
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
- HTML 이 271KB 예요(권장 200KB 이하) −2
- (참고) HSTS 365일
- (참고) X-Content-Type-Options 헤더 없음(호스팅이 정하는 값, 감점 없음)
- (참고) 브라우저 저장: localStorage
- (참고) 밖 데이터 저장소: Supabase
