# fixes.py — 「고칠 것」 읽는 도구 (한 벌)

메디노트 · 백신노트 · 츄구미가 같은 도구를 손으로 복사해 쓰다가 줄이 107~109개 갈라져,
한쪽에만 들어간 새 칸이 다른 쪽 장부 숫자를 틀리게 했습니다 (메디노트 이슈 #236).
그래서 **원본은 이 폴더의 `fixes.py` 하나**이고, 세 저장소는 받아 씁니다 (대표님 결정 2026-11-25 · MN-236-2).

공개 저장소이므로 이 도구에는 열쇠·계정·저장소 고유 설정을 넣지 않습니다. 저장소별 값은 각 저장소의 설정 파일에 둡니다.

## 앱 저장소에 두는 것

```
tools/fixes.py            이 폴더의 fixes.py 를 그대로 (손으로 고치지 않습니다)
tools/fixes.config.json   {"default_repo": "owner/name"} — 저장소마다 다른 유일한 값
tools/fixes.pin           source: hyunjeongshin83/QA-tool@<커밋>
                          sha256: <fixes.py 의 sha256>
```

## 받아 오기 · 새로 맞추기

```
SHA=<QA-tool 의 커밋>
curl -fsSL https://raw.githubusercontent.com/hyunjeongshin83/QA-tool/$SHA/tools/fixes/fixes.py -o tools/fixes.py
printf 'source: hyunjeongshin83/QA-tool@%s\nsha256: %s\n' $SHA "$(sha256sum tools/fixes.py | cut -d' ' -f1)" > tools/fixes.pin
python3 tools/fixes.py --pin-check
```

## 확인 (네트워크 안 씀)

`python3 tools/fixes.py --pin-check` — 이 파일이 pin 에 적힌 원본과 다르면 1 로 끝납니다. CI 에서 돌립니다.
도구를 고칠 때는 **여기서 고치고**, 세 저장소에 같은 SHA 를 받아 오는 PR 을 냅니다.
지표: 세 저장소 `tools/fixes.pin` 의 SHA 가 모두 같은가.

## 장부 자동 갱신 · 상태 말

- `fixes-report.yml` — 앱 저장소의 `.github/workflows/` 에 같은 내용으로 둡니다. main 에 병합되거나 이슈가 바뀌면 `FIXES.md` 를 다시 만들어 커밋합니다 (메디노트 #49 MN-49-2).
- 상태 말: `대기` · `환경 대기 · <무엇이 막는지>` (도구·망·콘솔이 막은 것 — 사람 대기에 세지 않음) · `반영됨 · #<PR 번호>` 또는 `<커밋>` · `보류 · <까닭>` · `진행 …`
- 결정 없이 30일 넘은 대기는 장부의 「오래된 대기」 절로 갑니다 (지우지 않음).

## 형식 문서도 한 벌

`tools/fixes/FIX-FORMAT.md` 가 원본입니다. 앱 저장소의 `docs/FIX-FORMAT.md` 에 그대로 두고, `tools/fixes.pin` 에 `format_sha256:` 줄을 더하면 `--pin-check` 가 이 문서도 같이 봅니다.
저장소마다 다른 것(막는것을 반드시 채우는 것 · 예외 · 츄구미의 uxcheck 와의 차이)은 **`docs/FIX-FORMAT.local.md`** 에 적습니다 — 공통 문서는 이 파일을 가리킵니다.

```
tools/fixes.pin   source: hyunjeongshin83/QA-tool@<커밋>
                  sha256: <fixes.py 의 sha256>
                  format_sha256: <docs/FIX-FORMAT.md 의 sha256>
```
