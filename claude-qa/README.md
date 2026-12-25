# Claude QA — 사용자 UX 점검 DB와 자동 점검

지금까지 MedIT·츄구미 작업에서 나온 **테스트 기록을 한곳에 모은 DB**와, 그 DB로 Claude Code 가
화면을 점검하고 고치고, 최신 디자인을 찾아 대표님 선호에 맞춰 반영하는 **프롬프트·코드**입니다.

## DB (`db/`)

| 파일 | 줄 | 무엇 |
|---|---|---|
| `targets.csv` | 12 | 점검할 공개 화면, 폭(390·768·1366), 묻지 않고 고쳐도 되는지 |
| `bug_patterns.csv` | 40 | 예전에 찾은 버그: 증상 · 원인 · 고침 · PR · 다시 잡는 자동 점검 |
| `qa_cases.csv` | 21 | 점검 항목과 기준값(자동 12 · 사람처럼 눌러 보기 4 · 규칙 5) |
| `design_prefs.csv` | 16 | 대표님이 말한 디자인 선호(말한 날짜·확정 여부) |
| `research_log.csv` | — | 디자인 리서치 기록(주간 실행이 채움) |
| `qa_runs.csv` | 실행마다 | 화면 × 폭마다 찾은 개수와 점수 |
| `android_dev_options.csv` | 77 | 안드로이드 개발자 옵션 77종 · 공식 문서(47)와 일반 지식(30) 구분 · QA에서 쓸 곳 — 설명은 [`ANDROID-DEV-OPTIONS.md`](ANDROID-DEV-OPTIONS.md) |
| `web_apis.csv` | 24 | 최신 표준 Web API 24종 · 공식 문서 주소 · 우리 앱에서 쓸 곳(`qa_use`) — 설명은 [`WEB-APIS.md`](WEB-APIS.md) |

## 돌리기 · 시험

```
npm test                              QA-tool 자체 시험(코드 점검기·DB 형식·스크립트 문법)
node claude-qa/code_scan.mjs <앱 폴더>   소스에서 문제를 「파일:줄」로 짚음(읽기만)
node claude-qa/code_scan.mjs <앱 폴더> --apply --rules dead_hash,small_font   안전한 것만 고침
```



```
npm i puppeteer
node claude-qa/run_qa.mjs
```
보고는 `reports/latest.md`. Claude Code 에서는 「QA 돌려」라고 하면 `.claude/skills/ux-qa` 절차를 따릅니다.

## 자동 실행 (`.github/workflows/claude-ux-qa.yml`)

| 언제 | 무엇 | 필요한 것 |
|---|---|---|
| 매일 10:20 | 기계 점검 → DB 에 쌓기 | 없음 |
| 매일 10:20 뒤 | Claude 가 거짓 경고를 거르고 고칠 것을 이슈 하나로 | 저장소 비밀값 `CLAUDE_CODE_OAUTH_TOKEN` |
| 금요일 10:50 | 최신 디자인 리서치 → 선호에 맞는 후보 | 같은 비밀값 |

앱 저장소를 실제로 고치는 일은 Claude Code 세션(각 앱 저장소)이 `targets.csv` 의 `auto_fix` 규칙대로 합니다.

## 첫 실행 (2026-12-20)

12개 화면 × 2~3개 폭. 개발 창구에서 두 가지를 찾아 바로 고쳤습니다(B29 PC 메뉴 숨김 → PR 60, B30 아이폰 확대 → PR 61).
남은 것: MedIT 홈페이지(작은 글씨·이름 없는 아이콘 단추·입력칸 13px), 츄구미(9~11px 글씨·7px 배너 점) — 둘 다 모양이 바뀌어 대표님 확인 대상.
이 점검은 공개 주소에 닿지 않는 환경이라 저장소 사본을 띄워 돌렸습니다(`--map`). GitHub Actions 에서는 공개 주소를 그대로 엽니다.

## 통합 100점 기준 v3 (2026-12-25)

접근성 25 · 화면 쓰임새 15 · 성능 20 · 보안 20 · 네트워크 10 · 저장소 5 · 유지보수 5 = **100점**. 보고 `reports/score_latest.md`, 기록 `db/score_runs.csv`(`rubric` 칸 = 판 번호), 배점과 근거 [`SCORE-V3.md`](SCORE-V3.md). v1(화면 100)·v2(200점) 기록은 그대로 남겨 견줄 수 있어요.

## 200점 기준 — 심화 점검 (2026-12-25 추가)

화면 점검이 100점에 닿은 뒤에도 더 나아지도록, `node claude-qa/deep_scan.mjs` 가 **보안 40 · 네트워크 30 · 데이터 저장소 15 · 유지보수 15 = 100점**을 더 잽니다.
화면 점검 100 + 심화 100 = **200점 기준**. 보고 `reports/deep_latest.md`, 기록 `db/deep_runs.csv`, 배점과 근거 [`DEEP-SCAN.md`](DEEP-SCAN.md), 항목 C29~C32.
GET 만 보내고, 찾은 비밀값 후보는 종류와 개수만 적습니다(공개 저장소).

## 페이지 트리 수집 (2026-12-21 추가)

`node claude-qa/crawl.mjs [--sites S01,S05] [--max 10]` — `db/sites.csv` 의 사이트를 링크로 따라가며 모으고,
페이지마다 목적(상품·상품 목록·양식·앱 화면·안내·소개·연구·문의)을 화면 신호로 알아본 뒤
`db/purpose_rules.csv` 기준(첫 화면·스크롤 길이·엄지 영역·24px 누르는 곳·한 줄 길이·줄 간격·대비·움직임 줄이기·양식 칸 수·배송비 안내)으로 잽니다.
결과: `reports/latest_tree.md`(트리와 고칠 것), `db/page_tree.csv`(주소마다 최신 한 줄). 근거는 `db/research_log.csv` R01~R07.
GitHub Actions 가 월·목 11:00(KST)에 실제 주소로 돌립니다.
