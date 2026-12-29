---
title: Gather Constants Under One Box
titleKo: 상수 묶음의 상자 하나
impact: MEDIUM
impactDescription: 파일의 상수를 한 번에 훑고 값마다 정한 이유를 확인합니다
appliesWhen:
  - 파일의 최상단에 상수를 추가하거나 옮길 때
  - 상수마다 상자를 따로 둔 파일을 고칠 때
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags, shape-write-one-name-on-one-row
tags: comments, boxes, constants
---

## Gather Constants Under One Box

**Impact: MEDIUM (파일의 상수를 한 번에 훑고 값마다 정한 이유를 확인합니다)**

파일의 상수는 한곳에 모으고 그 위에 상자 하나를 둡니다.
상수마다 상자를 두면 값보다 선이 더 많아 한눈에 읽을 수 없기 때문입니다.

| 상수 | 상자 |
| --- | --- |
| 이름으로 알 수 없는 사실이 있는 상수 | 이름 줄을 적습니다. 정한 근거, 초과하는 경우의 동작, 함께 바꿔야 하는 값이 해당합니다 |
| 이름을 옮긴 말밖에 적을 내용이 없는 상수 | 묶음에 함께 두고 이름 줄은 적지 않습니다 |
| 모든 상수가 이름으로 설명되는 파일 | 상자를 두지 않습니다 |

- 제목은 묶음의 이름입니다. 예: 주문 목록의 상수.
- 묶음의 상수 사이에는 빈 줄을 두지 않습니다.
- `as const` 객체 하나는 그 위에 상자를 두고 키마다 한 줄을 적습니다.
- 함수 안에서 한 번 쓰는 값에는 상자를 두지 않습니다.

**Incorrect 1 (상수마다 상자를 따로 둡니다):**

<<< ../examples/place-gather-constants-under-one-box/01-incorrect.ts

**Correct 1 (상수를 모으고 상자 하나에 이름마다 한 줄을 적습니다):**

<<< ../examples/place-gather-constants-under-one-box/02-correct.ts
