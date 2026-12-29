---
title: Diff Facts When Restyling or Moving
titleKo: 문체 변경과 절 이동 시 사실 대조
impact: HIGH
impactDescription: 글을 고치는 동안 파일 위치, id, 숫자, 인용이 표시 없이 빠지거나 바뀌는 일을 잡습니다
appliesWhen:
  - 설계서의 문체를 바꾸거나 절을 옮길 때
  - 설계서의 절 이름이나 질의 id를 바꿀 때
tags: verify, diff, facts
---

## Diff Facts When Restyling or Moving

**Impact: HIGH (글을 고치는 동안 파일 위치, id, 숫자, 인용이 표시 없이 빠지거나 바뀌는 일을 잡습니다)**

절을 옮길 때는 글을 고치지 않고 줄째 옮깁니다.
문체를 바꿀 때는 옛 판과 사실을 대조합니다.

| 작업 | 대조 |
| --- | --- |
| 절 옮기기 | 옛 줄이 전부 한 번씩 쓰였는지 셈. 그대로 옮기지 않은 줄은 낱말 대조 |
| 문체 바꾸기 | 파일 위치, Figma 노드 id, 질의 id, 시나리오 ID, 일자, 숫자, 인용을 옛 판에서 뽑아 새 판에 있는지 대조. 남는 항목은 일부러 뺀 항목만 |
| 이름 바꾸기 | 그 절 이름이나 질의 id를 가리키는 링크의 글자와 앵커, `목차`의 줄을 전부 찾아 고침. `check.mjs`의 링크 검사로 다시 확인 |

- 작업 전에 설계서 파일을 설계서 폴더 밖에 복사해 옛 판으로 둡니다. 설계서는 공유 저장소에 커밋하지 않기 때문입니다.
- 옮기는 중에 손으로 새 글을 끼워 넣지 않습니다.
- 옮기기와 고치기를 나눠 하고 단계마다 대조합니다.
- 일부러 뺀 값이 변경 전의 값이면 `Revisions`에 남깁니다.

**Incorrect 1 (표를 문단으로 바꾸면서 캡처 파일, 일자, `null` 1건, 질의 참조가 표시 없이 빠집니다):**

<<< ../examples/verify-diff-facts-when-restyling-or-moving/01-incorrect-1.markdown [옛 판]

<<< ../examples/verify-diff-facts-when-restyling-or-moving/01-incorrect-2.markdown [새 판]

**Correct 1 (절을 줄째 옮기고 옛 판에서 뽑은 사실을 새 판과 대조합니다):**

<<< ../examples/verify-diff-facts-when-restyling-or-moving/02-correct-1.markdown [새 판]

<<< ../examples/verify-diff-facts-when-restyling-or-moving/02-correct-2.markdown [보고]
