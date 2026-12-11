---
title: Mirror the Plan to the Board When Used
titleKo: 보드를 쓰는 프로젝트의 구현 계획 반영
impact: MEDIUM
impactDescription: 보드를 쓰는 프로젝트에서 설계서와 보드가 같은 단계와 질의를 가리키고 설계 내용의 원본은 파일로 남게 합니다
appliesWhen:
  - ascada 보드를 쓰는 프로젝트에서 사용자가 설계서의 구현 계획을 보드에 올리라고 할 때
  - 보드에서 받은 단계 상태나 질의 답변을 설계서에 옮길 때
  - 제외: 보드를 쓰지 않거나 사용자가 올리라고 하지 않은 경우
tags: stage, board, ascada, plan
---

## Mirror the Plan to the Board When Used

**Impact: MEDIUM (보드를 쓰는 프로젝트에서 설계서와 보드가 같은 단계와 질의를 가리키고 설계 내용의 원본은 파일로 남게 합니다)**

이 규칙은 ascada 보드를 쓰는 프로젝트에서 사용자가 올리라고 할 때만 적용합니다.
보드를 쓰지 않으면 설계서 파일만으로 끝까지 작업합니다.
보드에 올린 뒤에도 설계 내용의 원본은 파일입니다.
보드는 단계의 상태와 질의의 답을 받는 곳이기 때문입니다.

### 대응

| 설계서 | 보드 |
| --- | --- |
| `[ 구현 단계 ]`의 단계 | 노드. 선행 단계 = `deps`, 검사 명령 = `checkCommand`. 노드 id는 `[ 구현 단계 ]`에 더한 `노드` 칸에 기재 |
| 미결 질의 카드 | 그 단계 노드의 질문. 보드의 질문 도구 `ask_user`에 선택지와 추천을 그대로 옮김 |
| 닫힌 질의 카드 | 결정 |
| `SCREEN`, `STRUCTURE`의 내용 | 그 노드에 연결한 너겟 |

### 유의 사항

- 올린 뒤에도 설계서의 표와 카드를 지우지 않습니다.
- 보드에서 노드가 완료되면 `[ 구현 단계 ]`에서 그 단계의 상태를 `Done`으로 고칩니다.
- `Done` 밖의 상태 낱말은 `stage-split-work-into-gated-stages`가 정합니다.
- 보드에서 질의의 답이 오면 설계서의 카드를 제자리에서 닫고 `Revisions`에 한 줄을 더합니다.
- 보드 도구를 쓸 수 없는 환경이면 올리지 않고 그 사실을 사용자에게 알립니다. 설계서는 그대로 씁니다.

### 관련 규칙

- `question-close-cards-in-place-with-the-result`: 답이 온 카드를 닫는 법
- `stage-split-work-into-gated-stages`: 구현 단계 표와 상태

**Incorrect 1 (보드에 올린 뒤 설계서의 단계 표를 지우고 보드를 가리키기만 해 파일만으로는 계획을 읽을 수 없습니다):**

<<< ../examples/stage-mirror-the-plan-to-the-board-when-used/01-incorrect.txt

**Correct 1 (설계서의 표를 그대로 두고 올린 단계의 노드 id를 `노드` 칸에 적습니다):**

<<< ../examples/stage-mirror-the-plan-to-the-board-when-used/02-correct.txt
