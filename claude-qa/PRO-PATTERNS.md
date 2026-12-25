# 전문 공개 디자인 시스템에서 가져온 기준

대표님 요청(2026-12-24): "전문적 프로그램 몇개 코드타입 분석해서 qa-tool 업데이트 해주시겠어요".

공개 디자인 시스템 문서를 읽고 **패턴과 숫자만** 정리했습니다. 코드는 옮기지 않았습니다(라이선스 존중). 표는 `db/pro_patterns.csv`.

| 시스템 | 읽은 쪽 | 가져온 것 |
|---|---|---|
| GOV.UK Design System (영국 정부) | https://design-system.service.gov.uk/styles/layout | 쪽 최대 1020px, 한 줄 75자 이하, 본문 2/3 열, 작은 화면 먼저 |
| Android 창 크기 등급 (Material 3) | https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes | 600·840·1200·1600dp 경계 |
| CMS Design System (미국 메디케어·메디케이드) 접기 | https://design.cms.gov/components/accordion/ | 접기를 쓸 때·쓰지 말 때, 키보드·읽기·초점 |
| Chrome Modern Web Guidance 접기 | https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/accordion | 최신 표준 접기: ::details-content · interpolate-size · 찾기 가능 · summary 안 제목 금지 (P08) |
| web-features (W3C WebDX CG) | https://github.com/web-platform-dx/web-features | 기능별 Baseline·브라우저 버전 공식 데이터 (P09, `web_features_scout.mjs`) |
| WCAG 2.2 · Apple HIG | (공개 표준) | 누를 것 24px 최소, 44pt 권장 |

## 우리 점검에 넣은 것
- C22 긴 쪽 접기 · C23 화면 기계 평가 · C24 LLM 화면 평가 · C25 접근성 자동 검사(axe-core) — `db/qa_cases.csv`
- 접기는 "참고" 성격(법령·데모 설명·면책)만. 주 행동과 핵심 설명은 펼친 채로 둡니다(P04).
- 접기 방식은 C26: details/summary 기본, ::details-content 애니메이션은 덤, 움직임 줄이기 존중, summary 안에 제목 넣지 않기, 인쇄할 때 펼침. 새 웹 표준은 `db/web_features_watch.csv` 에서 Baseline 인지 먼저 보고 씁니다.
- C27·P10 (12/25): 화면을 만들기 전에 브리프(목적·대상·글꼴 위계·색·배치·그림·움직임·승인 기준)를 먼저 쓰고, 390·768·1440 세 너비에서 한 바퀴만 검토합니다. 거르기는 개수가 아니라 보이는 제목까지 확인합니다. 출처는 대표님이 붙여 준 프론트엔드 디자인 글(R12)이고, 방법만 옮기고 글의 문장·모델 비교·값은 옮기지 않았습니다.

## 다음에 더 볼 것 (확인 못 함)
- USWDS 반응형 경계값: 문서 쪽이 옮겨져 이번에 숫자를 읽지 못했어요.
- GOV.UK 경계값 숫자: 레이아웃 쪽에는 이름(태블릿·데스크톱)만 있고 숫자가 없었어요.
