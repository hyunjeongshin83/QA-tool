# 심화 점검 — 200점 기준

화면 점검(`run_qa.mjs`)이 100점에 닿은 화면은 **심화 점검(`deep_scan.mjs`) 100점**을 더해 200점 기준으로 봅니다.
화면 점검 점수는 화면마다 가장 최근 실행에서 가장 낮은 폭의 점수를 씁니다.

```
node claude-qa/deep_scan.mjs [--only T01,T06]
```
보고: `reports/deep_latest.md`(그날 것은 `reports/deep_<시각>.md`), 기록: `db/deep_runs.csv`.
GET 요청만 보내고, 쪽마다 같은 사이트 파일은 최대 30개만 받습니다. 양식·로그인·결제는 건드리지 않습니다.

## 배점

| 영역 | 점수 | 보는 것 | 감점 |
|---|---|---|---|
| 보안 | 40 | HTTPS 10 · 콘텐츠 보안 정책(CSP, 헤더나 `<meta http-equiv>`) 6 · 리퍼러 정책 3(없음 3, `unsafe-url` 3, `no-referrer-when-downgrade` 2, 모르는 값 1) · HSTS 3(없음·max-age 없음·0 은 3, 1년 미만 2) · 혼합 콘텐츠 6(브라우저가 막는 것: script·link·iframe·object·srcset·글꼴·숫자 IP 그림·fetch 하나에 2, https 로 바꿔 주는 것: img·audio·video·CSS 그림 하나에 1, CSP `upgrade-insecure-requests` 가 있으면 0) · http 로 보내는 양식 3 · 밖 스크립트 무결성(SRI) 6 · 새 창 링크 `rel="noopener"` 3 · CSP 품질(12/27 더함) 5: script-src(또는 default-src) 없음 2, 해시·nonce 없이 `'unsafe-inline'` 2, `'unsafe-eval'` 1, `object-src 'none'` 없음 1, `base-uri` 없음 1. 헤더와 meta 가 둘 다 있으면 하나라도 막으면 막힌 것으로 봄 · meta 정책 위치·무시되는 지시어(12/29 더함) 2: 헤더 정책 없이 meta CSP 앞에 실행되는 스크립트·스타일·불러오는 link 가 있으면 하나에 1(정책 밖에서 돎), meta 정책에 report-uri·frame-ancestors·sandbox 가 있으면 1(무시됨) · iframe sandbox 빠져나가기(12/30 더함) 2: 같은 출처(src 없음·srcdoc·같은 출처 주소) iframe 의 sandbox, 또는 스크립트로 주는 sandbox 값에 allow-scripts 와 allow-same-origin 이 함께 있으면 한 곳에 1 · GET 양식의 민감한 칸(12/27 더함) 4: action 이 실제 주소인 GET 양식에 비밀번호·이메일·전화 칸이 있으면 양식 하나에 2(주소에 실려 기록·Referer 로 샘) | 항목마다 위 점수까지(영역 합은 40을 넘지 않음) |
| 네트워크 | 30 | 첫 응답 800ms 이하 8 · HTML 200KB 이하 5 · HTML 압축 4 · 같은 사이트 JS·CSS 500KB 이하 5 · JS·CSS 압축 3(12/30 더함: 1.4KB 넘는 같은 사이트 JS·CSS 가 gzip·br·zstd 없이 오면 하나에 1) · 캐시 표시(cache-control·etag) 4 · 열리지 않는 파일 8 · 다른 사이트 연결 미리 열기 2(12/29 더함: Google Fonts 인데 fonts.gstatic.com preconnect·crossorigin 없음, 미리 열기 5곳 이상, 자기 사이트 미리 열기 — 하나에 1) · 다른 출처 파일 CORP 막힘 4(12/28 더함: same-origin·same-site 로 막히는 JS·CSS 한 개에 2) · 글꼴 표시 2(12/28 더함: Google Fonts 주소에 display= 없음·@font-face 에 font-display 없음 한 곳에 1) | |
| 데이터 저장소 | 15 | 브라우저로 나가면 안 되는 비밀값 후보(Anthropic·OpenAI·GitHub·Slack·AWS 키, 개인 키, Supabase `service_role`) 15 · 브라우저 저장소에 개인정보로 보이는 이름의 값 6 · 지속 저장 1(12/29 더함: JSON 으로 묶은 기록을 localStorage 에 쓰거나 IndexedDB 를 여는데 `navigator.storage.persist()` 가 없음) · 쿠키 4(Secure·SameSite 빠짐 2, `SameSite=None` 인데 Secure 없음 2, 로그인 쿠키로 보이는 이름에 HttpOnly 없음 2, `__Host-`·`__Secure-` 이름 규칙 어김 1) | 비밀값 후보는 한 개라도 −15 |
| 유지보수 | 15 | `<!DOCTYPE html>` 2 · `<html lang>` 2 · meta viewport 3 · 판이 고정 안 된 밖 파일(@latest 등) 6 · 쪽 안 스크립트 150KB 넘음 2 · 누르기 동작 속성이 정책에 막힘 2(12/29 더함) | |

감점 없이 **(참고)** 로만 적는 것: X-Content-Type-Options(호스팅이 정함), 공개용 키(Google `AIza…`, Supabase `anon`)와 그 제한 확인, 쓰는 브라우저 저장소(localStorage·sessionStorage·indexedDB), 밖 데이터 저장소(Supabase·Firebase·Apps Script·Netlify Functions), 남은 `console.log`, 주소 넘어감.

## 원칙

- **비밀값은 옮기지 않는다.** 찾으면 종류와 개수만 적는다. 이 저장소는 공개라 글자 하나도 보고서·이슈에 쓰지 않는다. 찾으면 그 키를 바로 바꾸고(폐기 후 재발급) 서버 쪽으로 옮긴다.
- **`<meta>` 정책은 `<head>` 안의 진짜 태그만 센다.** 본문의 코드 문자열·`<textarea>`·`<script>`·주석 속 `<meta …>` 글자는 정책이 아니다(builder.html 오검출, 12/25). 시험: `node --test claude-qa/tests/html_head.test.mjs`.
- **호스팅이 정하는 헤더는 다른 길을 적는다.** GitHub Pages 는 응답 헤더를 못 바꾼다. CSP·리퍼러는 `<meta>` 로 넣을 수 있어서 감점하고, HSTS·압축·캐시는 호스팅이 주는 값이라 GitHub Actions 실제 주소에서만 판단한다(사본 `--map` 결과는 참고).
- **공개용 키는 감점하지 않는다.** 브라우저에 두는 게 정상인 키다. 대신 쓰는 곳 제한과 표마다 접근 규칙(RLS)을 사람이 확인한다.
- **점수 기준을 올릴 때는 이 문서와 배점을 같이 고친다.** 새 항목은 `db/qa_cases.csv` 에 한 줄(C 번호)씩 더하고, 근거 주소를 `db/research_log.csv` 에 남긴다.

## 근거 (2026-12-25 에 읽은 쪽)

- web.dev, Time to First Byte — "most sites should strive to have a TTFB of 0.8 seconds or less": https://web.dev/articles/ttfb
- MITRE CWE-598, Use of HTTP Request With Sensitive Query String — 쿼리에 실린 값은 방문 기록·서버 기록·Referer 로 퍼짐, 본문·헤더로 보낼 것: https://cwe.mitre.org/data/definitions/598.html
- web.dev, Establish network connections early(preconnect·dns-prefetch) — 미리 열기로 100~500ms 절약, 글꼴은 crossorigin 필요, 너무 많으면 다른 자원을 늦춤: https://web.dev/articles/preconnect-and-dns-prefetch
- MDN, script-src-attr — 누르기 동작 속성은 script-src-attr → script-src → default-src 순으로 정책을 따름, 해시·nonce 는 속성을 허용하지 않음('unsafe-hashes' 필요): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src-attr
- MDN, Cross-Origin-Resource-Policy — same-origin·same-site 응답은 다른 출처 쪽에서 no-cors 로 불러도 막힘: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Resource-Policy
- MDN, font-display — 기본값 auto 는 글꼴을 받는 동안 「보이지 않는」 대체 글꼴로 그릴 수 있음, swap 은 바로 대체 글꼴로 보여 줌: https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display
- web.dev, Mitigate XSS with a strict CSP — 주소 허용 목록은 우회되기 쉽고, nonce·해시로 믿을 스크립트를 정하며 `object-src 'none'`·`base-uri 'none'` 을 함께 둠. 정적 쪽은 해시 방식: https://web.dev/articles/strict-csp
- MDN, Subresource Integrity — 밖(CDN) 파일이 바뀌거나 바꿔치기되는 것을 `integrity` 해시로 막음: https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity
- MDN, CSP frame-ancestors — 이 지시어는 `<meta>` 로는 안 되고 응답 헤더로만 됨(그래서 `<meta>` CSP 에는 넣지 않음): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors

## 근거 (2026-12-26 에 읽은 쪽)

- MDN, Referrer-Policy — 기본값은 `strict-origin-when-cross-origin`(값이 없거나 모르는 값이어도 이것). `unsafe-url` 은 https 쪽 주소 전체를 http 쪽에도 보냄. `no-referrer-when-downgrade` 는 옛 기본값으로, 다른 사이트에 경로·검색어까지 보냄. 여러 값이면 알아듣는 마지막 값을 씀: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy
- MDN, Strict-Transport-Security — 예시는 1년(31536000)·2년. 미리 넣기 목록(preload)은 max-age 1년 이상 + includeSubDomains + preload 가 조건: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security
- MDN, Mixed content — img·audio·video·CSS 그림은 브라우저가 https 로 바꿔 줌(숫자 IP 주소면 막음). script·link·iframe·srcset·fetch·글꼴은 막힘. CSP `upgrade-insecure-requests` 는 전부 https 로 바꿈. 양식(form action)은 이 쪽에 없어서, 혼합 콘텐츠가 아니라 「적은 내용이 암호 없이 감」으로 따로 셈: https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content
- MDN, Set-Cookie — `SameSite=None` 은 Secure 가 있어야 함. HttpOnly 는 스크립트가 못 읽게 해서 XSS 피해를 줄임. `__Secure-` 는 Secure, `__Host-` 는 Secure·Path=/·Domain 없음이 조건. SameSite 가 없을 때 Lax 로 보는 브라우저도 있음(전부는 아님): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
- MDN, Storage quotas and eviction criteria (12/29) — 기본(best-effort) 저장은 저장 공간이 모자라면 오래 안 쓴 사이트부터 통째로 지워지고, `navigator.storage.persist()` 로 지속 저장을 받으면 사용자가 지울 때만 지워짐. 파이어폭스는 묻는 창을 띄우고 크롬·사파리는 쓴 기록을 보고 알아서 정함: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- W3C Content Security Policy Level 3 §3.3 (12/29) — "policies in meta elements are not applied to content which precedes them", 그래서 meta 는 되도록 앞에 둠. meta 정책에서는 report-uri·frame-ancestors·sandbox 가 무시됨: https://w3c.github.io/webappsec-csp/
- MDN <iframe> (12/30) — 같은 출처 문서에 allow-scripts 와 allow-same-origin 을 함께 주면 문서가 sandbox 속성을 스스로 떼어 낼 수 있어 sandbox 가 없는 것과 같음(strongly discouraged): https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe
- Chrome Lighthouse, Enable text compression (12/30) — 글 파일(JS·CSS·HTML)을 gzip·Brotli 로 보내면 받는 양이 크게 줄고, 1.4KB 미만은 이득이 작아 빼고 봄: https://developer.chrome.com/docs/lighthouse/performance/uses-text-compression
- 값 판정은 `lib/deep_rules.mjs`, 시험은 `node --test claude-qa/tests/deep_rules.test.mjs`.
