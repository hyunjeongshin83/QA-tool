# 전문 공개 디자인 시스템에서 가져온 기준

대표님 요청(2026-12-24): "전문적 프로그램 몇개 코드타입 분석해서 qa-tool 업데이트 해주시겠어요".

공개 디자인 시스템 문서를 읽고 **패턴과 숫자만** 정리했습니다. 코드는 옮기지 않았습니다(라이선스 존중). 표는 `db/pro_patterns.csv`.

| 시스템 | 읽은 쪽 | 가져온 것 |
|---|---|---|
| GOV.UK Design System (영국 정부) | https://design-system.service.gov.uk/styles/layout | 쪽 최대 1020px, 한 줄 75자 이하, 본문 2/3 열, 작은 화면 먼저 |
| Android 창 크기 등급 (Material 3) | https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes | 600·840·1200·1600dp 경계 |
| CMS Design System (미국 메디케어·메디케이드) 접기 | https://design.cms.gov/components/accordion/ | 접기를 쓸 때·쓰지 말 때, 키보드·읽기·초점 |
| WCAG 2.2 · Apple HIG | (공개 표준) | 누를 것 24px 최소, 44pt 권장 |

## 우리 점검에 넣은 것
- C22 긴 쪽 접기 · C23 화면 기계 평가 · C24 LLM 화면 평가 · C25 접근성 자동 검사(axe-core) — `db/qa_cases.csv`
- 접기는 "참고" 성격(법령·데모 설명·면책)만. 주 행동과 핵심 설명은 펼친 채로 둡니다(P04).

## 다음에 더 볼 것 (확인 못 함)
- USWDS 반응형 경계값: 문서 쪽이 옮겨져 이번에 숫자를 읽지 못했어요.
- GOV.UK 경계값 숫자: 레이아웃 쪽에는 이름(태블릿·데스크톱)만 있고 숫자가 없었어요.
