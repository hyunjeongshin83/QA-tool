# 통합 100점 기준 v3

화면 쓰임새·접근성·성능·보안·네트워크·저장소·유지보수를 **한 장 100점**으로 합친 기준이에요.
점수는 실제로 부족한 항목 때문에만 내려가요. 억지로 깎는 항목은 없어요.

| 판 | 만점 | 내용 |
|---|---|---|
| v1 | 100 | 화면 점검(`run_qa.mjs`, 가장 낮은 폭) |
| v2 | 200 | 화면 100 + 심화 100(`deep_scan.mjs`) |
| **v3** | **100** | 아래 7개 영역. `db/score_runs.csv` 의 `rubric` 칸에 판 번호를 남겨요 |

v1·v2 점수는 `qa_runs.csv`·`deep_runs.csv` 에 그대로 있어서 견줄 수 있어요.

## 배점

| 영역 | 점수 | 어떻게 재나 |
|---|---|---|
| 접근성 | 25 | axe-core 로 WCAG 2.0·2.1·2.2 A·AA 규칙(`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`)을 휴대폰·PC 폭에서 돌려요. 어긴 규칙 하나마다 한 번: 치명 5, 심각 3, 보통 2, 가벼움 1 |
| 화면 쓰임새 | 15 | 화면 점검 점수(가장 낮은 폭) × 0.15 |
| 성능 | 20 | 휴대폰 폭·CPU 4배 느리게·느린 4G(왕복 150ms, 1.6Mbps) 가정. LCP 8 · CLS 6 · TBT 6. 좋음 기준 안이면 만점, 1.6배 안이면 절반, 넘으면 0. 못 재면 0 |
| 보안 | 20 | 심화 점검 보안 40점 × 0.35(14점) + 권장 응답 헤더 6점(nosniff 2 · 틀 넣기 막기 2 · Permissions-Policy 1 · COOP 1) |
| 네트워크 | 10 | 심화 점검 네트워크 30점 × 1/3 |
| 저장소 | 5 | 심화 점검 저장소 15점 × 1/3 (비밀값 후보가 나오면 0) |
| 유지보수 | 5 | 심화 점검 유지보수 15점 × 1/3 |

## 근거(읽은 쪽만)

- web.dev, Web Vitals — 좋음 기준 LCP 2.5초, INP 200ms, CLS 0.1, 75번째 백분위로 판단. TBT 는 실험실에서 잴 수 있는 INP 대리 지표: https://web.dev/articles/vitals
- W3C, WCAG 2.2 — 2.5.8 눌림 영역(최소) AA 24×24 CSS 픽셀, 2.4.11 초점 가려지지 않음(최소) AA, 3.3.8 접근 가능한 인증(최소) AA: https://www.w3.org/TR/WCAG22/
- OWASP Secure Headers Project, 권장 값 — `X-Content-Type-Options: nosniff`, `X-Frame-Options: deny`, CSP `frame-ancestors 'none'`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`: https://secure-headers-project.owasp.org/best-practices/

## 우리가 정한 것(근거 쪽에 없는 값)

- 성능 절반 구간(좋음 기준의 1.6배), TBT 기준 200ms(INP 좋음 값을 그대로 씀), 느린 4G·CPU 4배 값.
- 실험실 값은 한 번만 재서 회차마다 조금 흔들려요. 실제 사용자 값(75번째 백분위)은 아니에요.
- 영역 안 비율(보안 14 + 헤더 6 등).

## 호스팅이 막는 항목

GitHub Pages 는 응답 헤더를 바꿀 수 없어서 권장 헤더 4가지(6점)와 HSTS 는 `<meta>` 로 고칠 수 없어요.
`frame-ancestors` 는 `<meta>` CSP 로는 안 되고 헤더로만 돼요. 이 감점은 실제 부족한 것이라 남겨 두고,
고치려면 헤더를 넣을 수 있는 앞단(예: 헤더 설정이 되는 호스팅이나 CDN)을 두는 길이 있어요.

시험: `node --test claude-qa/tests/score_v3.test.mjs`
