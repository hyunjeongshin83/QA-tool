# 화면 평가(이미징 평가) — 2026-12-25 16:36 UTC

첫 화면을 찍어 복잡도·여백·색·가림을 재고, 쪽 길이와 긴 문단을 셉니다. 근거와 기준은 `claude-qa/VISUAL-EVAL.md`. 이 점수는 기계 기준이고, 최종 판단은 `claude-qa/prompts/llm_visual_review.md`로 LLM이 화면을 보고 합니다.

| 화면 | 폭 | 점수 | 화면 장수 | 접힌 곳 | 가림 | 주 단추 | 공간 분할/1만px | 글 묶음 | 여백 | 색감 | axe 심각 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T02 개발 창구 앱 만들기 | 390 | 95 | 1.2 | 1 | 0 | 10 | 14.16 | 23 | 0.61 | 24.5 | 0 |
| T02 개발 창구 앱 만들기 | 1366 | 94 | 1 | 1 | 0 | 12 | 0.01 | 36 | 0.67 | 17.7 | 0 |
| T07 MedIT 홈페이지 | 390 | 94 | 23.8 | 18 | 0 | 1 | 6.77 | 8 | 0.83 | 48.6 | 0 |
| T07 MedIT 홈페이지 | 1366 | 91 | 15 | 18 | 0 | 1 | 3.96 | 19 | 0.92 | 35.9 | 0 |
| T08 금연노트 앱 | 390 | 100 | 1.2 | 2 | 0 | 1 | 20.17 | 17 | 0.64 | 48.2 | 0 |
| T08 금연노트 앱 | 1366 | 100 | 1 | 2 | 0 | 1 | 8.87 | 18 | 0.51 | 47.2 | 0 |
| T09 금주노트 앱 | 390 | 100 | 1.5 | 2 | 0 | 1 | 21.63 | 16 | 0.63 | 48.7 | 0 |
| T09 금주노트 앱 | 1366 | 100 | 1.1 | 2 | 0 | 1 | 10.96 | 19 | 0.51 | 47.6 | 0 |
| T10 금주노트 안내 | 390 | 100 | 1.5 | 2 | 0 | 1 | 21.63 | 16 | 0.63 | 48.7 | 0 |
| T10 금주노트 안내 | 1366 | 90 | 1 | 0 | 0 | 2 | 18.75 | 12 | 0.42 | 53.4 | 0 |
| T11 NPCC 연구 허브 | 390 | 85 | 3.3 | 0 | 0 | 0 | 20.35 | 13 | 0.45 | 107.7 | 0 |
| T11 NPCC 연구 허브 | 1366 | 86 | 1.6 | 0 | 0 | 2 | 13.09 | 37 | 0.55 | 82.1 | 0 |
| T12 츄구미 자사몰 | 390 | 82 | 13.3 | 0 | 0 | 0 | 18.44 | 23 | 0.62 | 67.9 | 1 |
| T12 츄구미 자사몰 | 1366 | 80 | 13.3 | 0 | 0 | 0 | 7.94 | 14 | 0.45 | 66.2 | 1 |

## 고칠 점

- **T02 390px**: 첫 화면 글 묶음 23개(권장 18개 이하) −5 / 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1
- **T02 1366px**: 첫 화면 글 묶음 36개(권장 30개 이하) −6 / 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1
- **T07 390px**: 쪽이 화면 23.8장 길이예요(권장 15장 이하) −6 · axe: landmark-one-main×1, region×78
- **T07 1366px**: 쪽이 화면 15장 길이예요(권장 8장 이하) −9 · axe: landmark-one-main×1, region×78
- **T08 390px**: 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1, region×8
- **T08 1366px**: 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1, region×8
- **T09 390px**: 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1, region×8
- **T09 1366px**: 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1, region×8
- **T10 390px**: 접기에 ::details-content(신규 Baseline 2025-09)가 없어 여닫힘이 끊겨요. 덤으로 넣기(C26) · axe: landmark-one-main×1, page-has-heading-one×1, region×8
- **T10 1366px**: 첫 화면이 복잡해요(공간 분할 18.75/1만px, 권장 12 이하) −10 · axe: landmark-one-main×1, page-has-heading-one×1, region×5
- **T11 390px**: 첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10 / 색이 너무 많아요(colorfulness 107.7) −5 · axe: heading-order×1, region×1
- **T11 1366px**: 첫 화면이 복잡해요(공간 분할 13.09/1만px, 권장 12 이하) −2 / 첫 화면 글 묶음 37개(권장 30개 이하) −7 / 색이 너무 많아요(colorfulness 82.1) −5 · axe: heading-order×1, region×1
- **T12 390px**: 첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10 / 첫 화면 글 묶음 23개(권장 18개 이하) −5 / 접근성 검사(axe-core) 심각 1건 −3 · axe: aria-allowed-role×2, aria-required-children×1, landmark-one-main×1, region×87
- **T12 1366px**: 쪽이 화면 13.3장 길이예요(권장 8장 이하) −7 / 첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10 / 긴 쪽인데 접힌 곳(자세히 보기)이 없어요 → C22 접기 기준 / 접근성 검사(axe-core) 심각 1건 −3 · axe: aria-allowed-role×2, aria-required-children×1, landmark-one-main×1, region×86
