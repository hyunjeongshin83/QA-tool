# 화면 평가(이미징 평가) — 2026-12-25 10:00 UTC

첫 화면을 찍어 복잡도·여백·색·가림을 재고, 쪽 길이와 긴 문단을 셉니다. 근거와 기준은 `claude-qa/VISUAL-EVAL.md`. 이 점수는 기계 기준이고, 최종 판단은 `claude-qa/prompts/llm_visual_review.md`로 LLM이 화면을 보고 합니다.

| 화면 | 폭 | 점수 | 화면 장수 | 접힌 곳 | 가림 | 주 단추 | 공간 분할/1만px | 글 묶음 | 여백 | 색감 | axe 심각 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T12 츄구미 자사몰 | 390 | 76 | 13.3 | 0 | 0 | 0 | 18.08 | 23 | 0.62 | 66.3 | 3 |
| T12 츄구미 자사몰 | 1366 | 71 | 13.3 | 0 | 0 | 0 | 10.75 | 14 | 0.47 | 78.6 | 4 |

## 고칠 점

- **T12 390px**: 첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10 / 첫 화면 글 묶음 23개(권장 18개 이하) −5 / 접근성 검사(axe-core) 심각 3건 −9 · axe: aria-allowed-role×2, aria-required-children×1, color-contrast×2, landmark-one-main×1, region×87
- **T12 1366px**: 쪽이 화면 13.3장 길이예요(권장 8장 이하) −7 / 첫 화면에 눈에 띄는 주 행동 단추가 없어요 −10 / 긴 쪽인데 접힌 곳(자세히 보기)이 없어요 → C22 접기 기준 / 접근성 검사(axe-core) 심각 4건 −12 · axe: aria-allowed-role×2, aria-required-children×1, color-contrast×3, landmark-one-main×1, region×86
