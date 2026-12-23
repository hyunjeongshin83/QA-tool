---
name: ux-qa
description: MedIT·츄구미 공개 화면을 Claude QA DB 기준으로 한 바퀴 점검하고, 고칠 수 있는 것은 고치고, DB를 갱신한다. "QA 돌려", "버그 찾아", "화면 점검" 같은 요청에 쓴다.
---

# UX QA 한 바퀴

## 0. 읽을 것
- `claude-qa/db/targets.csv` — 어디를, 어떤 폭으로, 고쳐도 되는지(`auto_fix`)
- `claude-qa/db/qa_cases.csv` — 무엇을 재는지와 기준값
- `claude-qa/db/bug_patterns.csv` — 예전에 나온 버그. **같은 증상이 다시 나왔는지**부터 봅니다(회귀)
- `claude-qa/db/design_prefs.csv` — 대표님이 말한 디자인 선호. 고칠 때 이 방향을 벗어나지 않습니다

## 1. 기계 점검
```
npm i puppeteer        # 한 번
node claude-qa/run_qa.mjs                 # 전체
node claude-qa/run_qa.mjs --only T01,T08  # 일부
# 공개 주소가 막힌 환경: 저장소 사본을 띄우고 주소를 바꿔 엽니다
node claude-qa/run_qa.mjs --map "https://hyunjeongshin83.github.io/=http://localhost:8800/"
```
결과: `claude-qa/reports/latest.md`, 같은 폴더의 스크린샷, `db/qa_runs.csv` 한 줄씩.

### 1-2. 화면 평가(이미징 평가)
```
npm i puppeteer axe-core
node claude-qa/visual_eval.mjs --only T01,T07   # 첫 화면 복잡도·여백·색감·가림·쪽 길이·접근성
```
결과 `reports/visual_latest.md`, `db/visual_runs.csv`. 이어서 `claude-qa/prompts/llm_visual_review.md` 대로 찍힌 화면을 **직접 보고** LLM 평가를 합니다. 기준·근거는 `claude-qa/VISUAL-EVAL.md`.

## 2. 사람처럼 눌러 보기 (기계가 못 잡는 것)
`qa_cases.csv` 의 `manual` 줄(C13~C16)을 화면마다 합니다.
- 빈 상태에서 시작: 기록 0개, 시작일 없음, 로그아웃 상태 → 다음 길이 보이나(B17·B22)
- 역할별: 손님·회원·관리자 테스트 계정(각 앱 비밀값) — 값을 옮겨 적지 않음
- 결제: 테스트 모드만. 실제 결제 단추는 누르지 않음
- 시험으로 만든 이슈·PR·DB 줄은 끝나고 지우고, DB 가 백업과 같은지 확인(C16)

## 3. 거짓 경고 거르기
예시로 일부러 보여 주는 오류 글, 첫 화면 덮개(splash), 옆으로 밀어 보는 메뉴, 점검 환경의 네트워크 막힘은 문제가 아닙니다. 이런 것이 점수를 깎았다면 `run_qa.mjs` 를 고쳐 다음부터 안 나오게 하고 그 사실을 보고에 한 줄 씁니다.

## 4. 고치기
순서·보관·멈춤 조건은 `claude-qa/FIX-LOOP.md` 를 따릅니다(고치기 전 main 커밋 기록 → 한 갈래씩 → 점수가 떨어지면 되돌림 → 최대 3바퀴).
쪽이 길면(C22) 법령·데모·면책처럼 참고 성격 설명만 "자세히 보기"로 접습니다(글은 지우지 않음).
- `auto_fix=yes`: 앱 저장소에 브랜치(`claude/qa-…`) → 초안 PR → 리뷰 준비 → **봇 리뷰가 끝날 때까지 기다림** → 지적 고침 → 병합 → 공개 주소 390·1366px 재확인.
- `auto_fix=ask`: PR 까지 만들고 멈춤. 보고 맨 앞에 「병합할까요?」 한 줄.
- 건강·법령·개인정보 문구, 화면 구조가 크게 바뀌는 것, 디자인 선호(`design_prefs.csv`)와 다른 방향은 늘 묻습니다.
- 한 PR 에 한 가지. 같은 파일을 만지는 열린 PR 이 있으면 보고에 적습니다.

## 5. DB 갱신
- 새 버그: `bug_patterns.csv` 에 `Bnn` 다음 번호로 한 줄.
- 같은 모양이 세 번째: QA-tool 에 `[기준]` 이슈로 올리고 `qa_cases.csv` 에 자동 점검 줄을 더합니다.
- 공개 저장소 규칙(CLAUDE.md)을 지킵니다.

## 6. 보고
첫 줄: 대표님이 할 일(없으면 「할 일 없음」). 그다음 고친 것, 찾았지만 못 고친 것, 확인 못 한 것. 짧게.
