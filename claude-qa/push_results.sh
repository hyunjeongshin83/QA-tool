#!/usr/bin/env bash
# 점검 결과 커밋을 올린다. 다른 실행이 먼저 올렸으면 새로 받아 다시 올린다(최대 5번).
# db/*.csv 는 줄을 덧붙이기만 해서 .gitattributes 의 merge=union 으로 양쪽 줄을 모두 남기고,
# reports 의 latest 같은 덮어쓰는 파일이 겹치면 이번 실행 것을 남긴다(-X theirs: rebase 에서는 다시 올리는 쪽).
set -u
for i in 1 2 3 4 5; do
  if git pull --rebase --autostash -X theirs && git push; then echo "올림(시도 $i)"; exit 0; fi
  git rebase --abort 2>/dev/null || true
  echo "겹침 — $((i * 10))초 뒤 다시"; sleep $((i * 10))
done
echo "5번 모두 실패" >&2; exit 1
