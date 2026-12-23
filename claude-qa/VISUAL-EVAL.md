# 화면 평가(이미징 평가) — 사람이 쓰기에 만족스러운지 재는 방법

대표님 요청(2026-12-24): "이미징 평가라고 하나 휴먼 인터페이스 만족도 높이는 알고리즘", "api 찾아오고 업데이트 하는 코드도 넣어주세요", "그것도(긴 쪽 접기) qa-tool에 넣어주세요".

## 두 단계
1. **기계 평가** `node claude-qa/visual_eval.mjs` — 무료. 첫 화면을 찍어 아래 숫자를 재고 100점에서 깎습니다. 결과 `reports/visual_latest.md`, 기록 `db/visual_runs.csv`.
2. **LLM 평가** `prompts/llm_visual_review.md` — 찍은 화면을 Claude가 직접 보고 5갈래로 비평·점수. 결과 `reports/llm_visual_latest.md`.

## 기계 평가 지표와 근거
| 지표 | 뜻 | 근거 |
|---|---|---|
| 공간 분할 잎/1만px | 첫 화면을 밝기 분산으로 4등분해 간 조각 수. 많을수록 복잡 | Reinecke 외 CHI 2013(quadtree 기반 시각 복잡도) — 복잡도가 높을 때 첫인상 호감이 가장 크게 떨어짐 |
| 글 묶음 수 · 그림 영역 수 | 첫 화면에 따로 보이는 글 덩어리·그림 수 | 같은 논문의 복잡도 모델 입력값 |
| colorfulness | Hasler & Süsstrunk 2003 공식 | 같은 논문의 색감 모델. 색감 영향은 복잡도보다 작음 → 감점 작게 |
| 여백 | 가장 흔한 색(배경)과 비슷한 색의 비율 | 여백이 적으면 복잡도가 올라감 |
| 화면 장수 | 쪽 높이 ÷ 화면 높이 | NN/g 시선추적: 보는 시간 57%가 첫 화면, 81%가 첫 세 화면 (research_log R01) |
| 가림 | 첫 화면 누를 것이 떠 있는(fixed) 단추에 가린 수 | B32(홈페이지 첫 화면 단추 겹침) |
| 주 단추 | 첫 화면에 배경색 있는 36px 이상 단추 | NN/g: 첫 화면에 주 행동 |
| axe 심각 | axe-core 접근성 위반 critical+serious | 무료(MPL-2.0), api_catalog A01 |

## 기준값 (임시, 2026-12-24)
- 화면 장수: 휴대폰 15장, PC 8장 이하. 넘으면 C22(긴 설명 접기)를 먼저 봄.
- 공간 분할: 휴대폰 24, PC 12 이하. 대표님 사이트 11곳 첫 측정 분포의 위쪽으로 잡은 임시값입니다. `visual_runs.csv` 가 4주 쌓이면 분포로 다시 맞춥니다.
- 글 묶음: 휴대폰 18, PC 30 이하.
- 이 값을 바꾸면 `visual_eval.mjs` 의 `score()` 와 이 표를 함께 고칩니다.

## 출처 (실제로 읽은 쪽)
- Reinecke, Yeh, Miratrix, Mardiko, Zhao, Liu, Gajos. Predicting Users' First Impressions of Website Aesthetics With a Quantification of Perceived Visual Complexity and Colorfulness. CHI 2013 — https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf
- Duan 외. UICrit: Enhancing Automated Design Evaluation with a UI Critique Dataset. UIST 2024 — https://arxiv.org/html/2407.08850v3
- NN/g Scrolling and Attention — research_log R01
