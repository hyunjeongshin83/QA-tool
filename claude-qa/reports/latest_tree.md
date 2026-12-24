# 페이지 트리 점검 2026-12-24T0822Z

목적은 화면 신호로 자동으로 알아본 것입니다(확신도 0~1). 점수는 목적별 기준(db/purpose_rules.csv)으로 뺀 값입니다.

## S01 MedIT 홈페이지·개발 창구 — 19쪽 · 소개 2 · 안내·강의 10 · 앱 화면 3 · 입력·신청 4

- `/` **소개**(0.23) 390:94 1366:79 — 약을 잊는 사람은 없어야 합니다. MedIT이 기억합니다.
  - `/medit-tech.html` **안내·강의**(0.32) 390:100 1366:85 — 약을 잊는 사람은 없어야 합니다. MedIT이 기억합니다.
    - `/medit-install.html` **앱 화면**(0.3) 390:98 1366:98 — PnP 설치 V1 · 샘플·매핑 단계
  - `/medit-en.html` **안내·강의**(0.27) 390:94 1366:87 — No one should forget their medication. MedIT remembers for y
  - `/medit-app-dark.html` **앱 화면**(0.4) 390:100 1366:100 — 복약 관리 시스템
  - `/medit-patient.html` **앱 화면**(0.33) 390:94 1366:94
- `/dev-desk/` **안내·강의**(0.27) 390:100 1366:100 — 개발하다 막히면, 숙명 바이브 Rx 개발 창구에 물어보세요
  - `/dev-desk/survey.html` **입력·신청**(0.43) 390:95 1366:95 — 약대 바이브코딩 동아리: 무엇을, 왜 만드나요
  - `/dev-desk/setup.html` **입력·신청**(0.38) 390:100 1366:100 — 개발 시작 전 GitHub 세팅 카드
  - `/dev-desk/issues.html` **안내·강의**(0.44) 390:100 1366:100 — 이슈 등록 매뉴얼
    - `/dev-desk/?chat=1` **안내·강의**(0.32) 390:100 1366:100 — 개발하다 막히면, 숙명 바이브 Rx 개발 창구에 물어보세요
      - `/dev-desk/winfix.html` **소개**(0.31) 390:94 1366:99 — 윈도우 실행 고침방
  - `/dev-desk/test.html` **입력·신청**(0.31) 390:100 1366:100 — 개발자 테스트: 고칠 곳과 코드 보내기
  - `/dev-desk/c04-lecture.html` **안내·강의**(0.33) 390:100 1366:98 — 바이브코딩 기초
  - `/dev-desk/c04.html` **안내·강의**(0.35) 390:99 1366:95 — 바이브코딩 기초 실습 키트
  - `/dev-desk/devknow.html` **안내·강의**(0.56) 390:100 1366:95 — 개발 지식: 바이브코딩 기초
  - `/dev-desk/books.html` **안내·강의**(0.38) 390:100 1366:99 — 요즘 바이브코딩 책
  - `/dev-desk/builder.html` **입력·신청**(0.25) 390:94 1366:94
  - `/dev-desk/en.html` **안내·강의**(0.43) 390:100 1366:95 — Stuck while coding? Ask the Vibe Rx Dev Desk.

### 고칠 것 (점수 낮은 순)
- `/` 1366px 79점: 15화면 길이(첫 세 화면이 보는 시간의 81%) · 24px 미만 누르는 곳(WCAG 2.5.8) 21곳 예: a 24x22 / a 24x22 / a 36x22 · 한 줄이 긴 글 5곳 예: p 약 67자 / p 약 139자 / p 약 67자 · 움직임 줄이기 미지원 1곳 예: 계속 도는 움직임 8/16개가 움직임 줄이기 설정에서도 안 멈춤
- `medit-tech.html` 1366px 85점: 24px 미만 누르는 곳(WCAG 2.5.8) 19곳 예: a 65x22 / a 77x22 / a 64x22 · 한 줄이 긴 글 6곳 예: p 약 80자 / p 약 77자 / p 약 77자
- `medit-en.html` 1366px 87점: 24px 미만 누르는 곳(WCAG 2.5.8) 19곳 예: a 50x22 / a 58x22 / a 79x22 · 한 줄이 긴 글 3곳 예: p 약 196자 / p#rx-law-timeline 약 136자 / p 약 96자
- `/` 390px 94점: 23.8화면 길이(첫 세 화면이 보는 시간의 81%) · 움직임 줄이기 미지원 1곳 예: 계속 도는 움직임 8/13개가 움직임 줄이기 설정에서도 안 멈춤
- `medit-en.html` 390px 94점: 글자 대비 4.5:1 미만 3곳 예: p 4.2:1 / p 3.4:1 / p 2.1:1
- `medit-patient.html` 390px 94점: 큰 제목(h1) 없음
- `medit-patient.html` 1366px 94점: 큰 제목(h1) 없음
- `dev-desk/builder.html` 390px 94점: 큰 제목(h1) 없음
- `dev-desk/builder.html` 1366px 94점: 큰 제목(h1) 없음
- `dev-desk/winfix.html` 390px 94점: 주 행동 단추를 못 찾음
- `dev-desk/survey.html` 390px 95점: 양식 칸 14개(12개 안팎 권장)
- `dev-desk/survey.html` 1366px 95점: 양식 칸 14개(12개 안팎 권장)

## S02 금연노트 — 3쪽 · 소개 1 · 연구 자료 1 · 안내·강의 1

- `/` **소개**(0.5) 390:94 1366:94
  - `/SmokeFree_app.html` **연구 자료**(0.36) 390:100 1366:99
  - `/en/` **안내·강의**(0.45) 390:100 1366:100 — A quit-smoking companion that fits in your pocket

### 고칠 것 (점수 낮은 순)
- `/` 390px 94점: 큰 제목(h1) 없음
- `/` 1366px 94점: 큰 제목(h1) 없음
- `SmokeFree_app.html` 1366px 99점: 한 줄이 긴 글 1곳 예: p.disc 약 48자

## S03 금주노트 — 3쪽 · 소개 1 · 연구 자료 1 · 안내·강의 1

- `/` **소개**(0.5) 390:94 1366:94
  - `/NonAlcohol_app.html` **연구 자료**(0.36) 390:100 1366:99
  - `/en/` **안내·강의**(0.45) 390:100 1366:100 — A companion for quitting or cutting down on alcohol

### 고칠 것 (점수 낮은 순)
- `/` 390px 94점: 큰 제목(h1) 없음
- `/` 1366px 94점: 큰 제목(h1) 없음
- `NonAlcohol_app.html` 1366px 99점: 한 줄이 긴 글 1곳 예: p.disc 약 48자

## S04 NPCC 연구 허브 — 1쪽 · 소개 1

- `/` **소개**(0.47) 390:98 1366:98 — 독성물질 연구의 근거를 한곳에.

### 고칠 것 (점수 낮은 순)
- `/` 390px 98점: 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 298x21
- `/` 1366px 98점: 24px 미만 누르는 곳(WCAG 2.5.8) 1곳 예: a 298x21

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
