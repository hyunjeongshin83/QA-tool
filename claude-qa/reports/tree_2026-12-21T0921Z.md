# 페이지 트리 점검 2026-12-21T0921Z

목적은 화면 신호로 자동으로 알아본 것입니다(확신도 0~1). 점수는 목적별 기준(db/purpose_rules.csv)으로 뺀 값입니다.

## S01 MedIT 홈페이지·개발 창구 — 18쪽 · 소개 1 · 안내·강의 7 · 앱 화면 3 · 입력·신청 3 · 연구 자료 4

- `/` **소개**(0.21) 390:91 1366:74 — 약을 잊는 사람은 없어야 합니다. MedIT이 기억합니다.
  - `/medit-tech.html` **안내·강의**(0.32) 390:98 1366:83 — 약을 잊는 사람은 없어야 합니다. MedIT이 기억합니다.
    - `/medit-install.html` **앱 화면**(0.3) 390:98 1366:98 — PnP 설치 V1 · 샘플·매핑 단계
  - `/medit-en.html` **안내·강의**(0.27) 390:98 1366:87 — No one should forget their medication. MedIT remembers for y
  - `/medit-app-dark.html` **앱 화면**(0.4) 390:100 1366:100 — 복약 관리 시스템
  - `/medit-patient.html` **앱 화면**(0.33) 390:94 1366:94
- `/dev-desk/` **안내·강의**(0.27) 390:98 1366:93 — 개발하다 막히면, MedIT 개발 창구에 물어보세요
  - `/dev-desk/survey.html` **입력·신청**(0.43) 390:93 1366:93 — 약대 바이브코딩 동아리: 무엇을, 왜 만드나요
  - `/dev-desk/setup.html` **입력·신청**(0.38) 390:93 1366:93 — 개발 시작 전 GitHub 세팅 카드
    - `/dev-desk/downloads/medit-question.yml` **연구 자료**(1) 390:100 1366:100
    - `/dev-desk/downloads/medit-review.yml` **연구 자료**(1) 390:100 1366:100
    - `/dev-desk/downloads/claude.yml` **연구 자료**(1) 390:100 1366:100
  - `/dev-desk/issues.html` **안내·강의**(0.4) 390:98 1366:93 — 이슈 등록 매뉴얼
  - `/dev-desk/c04-lecture.html` **안내·강의**(0.33) 390:100 1366:98 — 바이브코딩 기초
  - `/dev-desk/c04.html` **안내·강의**(0.35) 390:99 1366:95 — 바이브코딩 기초 실습 키트
  - `/dev-desk/builder.html` **입력·신청**(0.28) 390:94 1366:94
  - `/dev-desk/en.html` **안내·강의**(0.43) 390:100 1366:95 — Stuck while coding? Ask the MedIT Dev Desk.
  - `/dev-desk/downloads/build.yml` **연구 자료**(1) 390:100 1366:100

### 고칠 것 (점수 낮은 순)
- `/` 1366px 74점: 주 행동 단추가 2번째 화면 · 24.2화면 길이(첫 세 화면이 보는 시간의 81%) · 24px 미만 누르는 곳(WCAG 2.5.8) 21곳 예: a 24x22 / a 24x22 / a 36x22 · 한 줄이 긴 글 5곳 예: p 약 67자 / p 약 69자 / p 약 67자 · 글자 대비 4.5:1 미만 1곳 예: p 4.5:1
- `medit-tech.html` 1366px 83점: 24px 미만 누르는 곳(WCAG 2.5.8) 19곳 예: a 65x22 / a 77x22 / a 64x22 · 한 줄이 긴 글 6곳 예: p 약 80자 / p 약 77자 / p 약 77자 · 글자 대비 4.5:1 미만 1곳 예: p 3.8:1
- `medit-en.html` 1366px 87점: 24px 미만 누르는 곳(WCAG 2.5.8) 19곳 예: a 50x22 / a 58x22 / a 79x22 · 한 줄이 긴 글 3곳 예: p 약 196자 / p#rx-law-timeline 약 136자 / p 약 96자
- `/` 390px 91점: 주 행동 단추가 4번째 화면 · 46.8화면 길이(첫 세 화면이 보는 시간의 81%)
- `dev-desk/` 1366px 93점: 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 94x22 · 한 줄이 긴 글 6곳 예: p.note 약 88자 / p.note 약 88자 / p.note 약 88자
- `dev-desk/survey.html` 390px 93점: 양식 칸 50개(12개 안팎 권장) · 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 97x22
- `dev-desk/survey.html` 1366px 93점: 양식 칸 50개(12개 안팎 권장) · 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 97x22
- `dev-desk/setup.html` 390px 93점: 양식 칸 23개(12개 안팎 권장) · 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 97x22
- `dev-desk/setup.html` 1366px 93점: 양식 칸 23개(12개 안팎 권장) · 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 97x22
- `dev-desk/issues.html` 1366px 93점: 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 97x22 · 한 줄이 긴 글 6곳 예: p.note 약 88자 / p.note 약 88자 / p.note 약 88자
- `medit-patient.html` 390px 94점: 큰 제목(h1) 없음
- `medit-patient.html` 1366px 94점: 큰 제목(h1) 없음

## S05 츄구미 자사몰 — 22쪽 · 소개 2 · 상품 목록 3 · 안내·강의 8 · 앱 화면 9

- `/` **소개**(0.22) 390:81 1366:83 — ChewGumi — wellness in one bite
  - `/subscribe.html` **상품 목록**(0.29) 390:90 1366:90 — Arrives every month, on its own ChewGumi
  - `/about.html` **안내·강의**(0.36) 390:90 1366:88 — Wellness in one bite, ChewGumi
  - `/notice.html` **안내·강의**(0.75) 390:94 1366:90 — Notice
    - `/?line=travel` **상품 목록**(0.19) 390:85 1366:88 — ChewGumi — wellness in one bite
    - `/?line=doit` **상품 목록**(0.19) 390:85 1366:88 — ChewGumi — wellness in one bite
    - `/posts.html` **앱 화면**(0.5) 390:98 1366:98 — Posts
      - `/boards.html` **앱 화면**(1) 390:100 1366:100 — Boards
        - `/members.html` **앱 화면**(0.64) 390:94 1366:98 — Members
        - `/message.html` **앱 화면**(0.64) 390:96 1366:100 — Message
  - `/review.html` **소개**(0) 390:94 1366:90 — Review
  - `/qna.html` **안내·강의**(1) 390:94 1366:90 — Q&A
  - `/reports.html` **앱 화면**(0.27) 390:90 1366:90 — Your feedback shapes what we make next
  - `/guide.html` **안내·강의**(0.5) 390:90 1366:85 — Guide
  - `/faq.html` **안내·강의**(0.38) 390:89 1366:88 — FAQ
  - `/tracking.html` **앱 화면**(0.78) 390:92 1366:92 — Delivery
  - `/terms.html` **안내·강의**(0.75) 390:90 1366:85 — Terms of Service
  - `/privacy.html` **안내·강의**(0.71) 390:90 1366:85 — Privacy Policy
  - `/console.html` **앱 화면**(0.5) 390:98 1366:98 — Console
    - `/help.html` **안내·강의**(0.43) 390:100 1366:100 — Help
  - `/cart.html` **앱 화면**(0.83) 390:90 1366:90 — Cart
  - `/wish.html` **앱 화면**(0.83) 390:90 1366:90 — Wishlist

### 고칠 것 (점수 낮은 순)
- `/` 390px 81점: 13.2화면 길이(첫 세 화면이 보는 시간의 81%) · 위 구석 작은 닫기 1곳 예: button.c-x 35x43 · 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 257x15 / a 40x19 / a 51x19 · 줄 간격 1.4 미만 1곳 예: p.nl-note 1.20 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `/` 1366px 83점: 13.3화면 길이(첫 세 화면이 보는 시간의 81%) · 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 307x19 / a 40x19 / a 51x19 · 한 줄이 긴 글 1곳 예: p.nl-note 약 177자 · 줄 간격 1.4 미만 1곳 예: p.nl-note 1.20 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `guide.html` 1366px 85점: 24px 미만 누르는 곳(WCAG 2.5.8) 6곳 예: a 34x24 / a 92x24 / a 75x24 · 한 줄이 긴 글 19곳 예: p.lead 약 124자 / p 약 118자 / li 약 115자
- `terms.html` 1366px 85점: 24px 미만 누르는 곳(WCAG 2.5.8) 6곳 예: a 34x24 / a 92x24 / a 75x24 · 한 줄이 긴 글 40곳 예: p#cgLegalNote 약 126자 / p.lead 약 126자 / p 약 114자
- `privacy.html` 1366px 85점: 24px 미만 누르는 곳(WCAG 2.5.8) 20곳 예: a 734x21 / a 734x21 / a 734x21 · 한 줄이 긴 글 40곳 예: p#cgLegalNote 약 126자 / p.lead 약 126자 / p 약 114자
- `?line=travel` 390px 85점: 위 구석 작은 닫기 1곳 예: button.c-x 35x43 · 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 257x15 / a 40x19 / a 51x19 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `?line=doit` 390px 85점: 위 구석 작은 닫기 1곳 예: button.c-x 35x43 · 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 257x15 / a 40x19 / a 51x19 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `about.html` 1366px 88점: 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a 32x14 / a 84x14 / a 69x14 · 한 줄이 긴 글 2곳 예: p.num-note 약 154자 / p 약 123자
- `faq.html` 1366px 88점: 24px 미만 누르는 곳(WCAG 2.5.8) 5곳 예: a 34x24 / a 92x24 / a 75x24 · 한 줄이 긴 글 1곳 예: p.lead 약 124자 · 줄 간격 1.4 미만 1곳 예: p.lead 1.20
- `?line=travel` 1366px 88점: 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 307x19 / a 40x19 / a 51x19 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `?line=doit` 1366px 88점: 24px 미만 누르는 곳(WCAG 2.5.8) 7곳 예: a.tb-link 307x19 / a 40x19 / a 51x19 · 글자 대비 4.5:1 미만 1곳 예: p.tri-lead 1.0:1
- `faq.html` 390px 89점: 24px 미만 누르는 곳(WCAG 2.5.8) 5곳 예: a 34x24 / a 92x24 / a 75x24 · 줄 간격 1.4 미만 1곳 예: p.lead 1.20
