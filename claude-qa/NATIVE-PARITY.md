# 화면 읽기(스크린리더) — 웹 점검과 네이티브(안드로이드·iOS) 대응표

웹 화면을 점검할 때 「네이티브 앱이라면 이렇게 읽혔을 것」과 맞춰 보기 위한 표입니다. `code_scan.mjs` 의 화면 읽기 규칙이 이 표를 따릅니다.

## 먼저 알아둘 것

- 아래는 Android(TalkBack)·iOS(VoiceOver)의 **일반적인 개념 대응**이며 제 지식으로 정리했습니다. 기기 버전·읽기 설정에 따라 실제 낭독이 다를 수 있어 **실기기에서 직접 확인한 것은 아닙니다.**
- 이 저장소는 공개라 일반 기준만 둡니다. 앱별 결과는 해당 앱 저장소 이슈에 둡니다.

## 대응표

| 화면 읽기가 알려 주는 것 | 웹 | Android(TalkBack) | iOS(VoiceOver) | code_scan 규칙 |
|---|---|---|---|---|
| 이름 | `aria-label` · `<label for>` · 안의 글 | `contentDescription` · `labelFor` | `accessibilityLabel` | `input_no_label` · `unnamed` · `img_noalt` |
| 역할(무엇인지) | `<button>` · `role=` | 위젯 클래스 · `roleDescription` | `accessibilityTraits`(button 등) | `click_no_role` |
| 상태(켜짐·선택) | `aria-checked` · `aria-expanded` | `stateDescription` · 체크 상태 | `accessibilityValue` · traits(selected) | (규칙 예정: 접기·토글) |
| 제목 이동 | `<h1>~<h6>` | `accessibilityHeading` | Heading 로터 | `heading_skip` |
| 링크 모아 보기 | `<a>` 글 | 링크 목록 | 링크 로터 | `vague_link` |
| 읽는 순서 | 문서 순서 · `tabindex` | 접근성 순회 순서 | 접근성 요소 순서 | `tabindex_positive` |
| 숨김 | `aria-hidden` · `inert` | `importantForAccessibility=no` | `accessibilityElementsHidden` | `aria_hidden_focusable` |
| 읽는 언어 | `<html lang>` | 로케일 | 언어 자동 전환 | `html_no_lang` |
| 터치 목표 | 44px (WCAG 2.5.5 AAA 기준 · 우리 기준) | 48dp | 44pt | `small_tap` · 화면 점검 `small_tap` |
| 동작(눌러서 실행) | click · Enter · Space | `ACTION_CLICK` | `accessibilityActivate` | `click_no_role` |

## 시험 방법 (네이티브 비교)

1. **정적**: `node claude-qa/code_scan.mjs <앱 폴더>` 로 위 규칙을 「파일:줄」로 짚습니다(읽기만).
2. **화면**: `run_qa.mjs` 의 `unnamed`·`small_tap`·`dup_label` 이 실제 화면에서 같은 것을 셉니다.
3. **실기기**: 안드로이드는 TalkBack(설정>접근성)으로, iOS는 VoiceOver 로 같은 화면을 한 번 훑어 위 표의 「이름·역할·상태」가 읽히는지 듣습니다. 같은 기능이 네이티브 앱에도 있으면 두 화면의 낭독을 견줍니다(이름·역할이 네이티브와 같은 말로 나오는지).
4. 고칠 것은 그 앱 저장소 이슈로 — 눈에 보이는 변경은 해당 앱 규칙대로 확인을 받습니다. 기계적으로 안전한 것(`html_no_lang`, `dead_hash`, `small_font`)만 `--apply --rules …` 로 고칠 수 있습니다.

## 지금 코드 점검에서 나오는 것 (2026-12-25 · 정적 · 상한선)

앱 저장소 세 곳에 돌린 결과 규칙별 개수는 이슈에 있습니다. 정적 읽기라 동적으로 만든 화면·CSS 덮어쓰기는 모르므로 실제 화면 점검과 함께 봅니다.
