---
title: Shrink the Exception List
titleKo: 줄어들기만 하는 예외 파일 목록
impact: MEDIUM
impactDescription: 이미 있는 서버도 새 코드부터 규칙을 지키고 남은 일이 숫자로 보입니다
appliesWhen:
  - 이미 코드가 있는 서버에 층의 린트를 처음 켤 때
  - 린트의 예외 파일을 더하거나 뺄 때
requiresSelected: tooling-block-layer-violations-with-lint
tags: tooling, lint, migration
---

## Shrink the Exception List

**Impact: MEDIUM (이미 있는 서버도 새 코드부터 규칙을 지키고 남은 일이 숫자로 보입니다)**

아직 규칙을 지키지 못하는 파일은 규칙을 끄지 않고 `overrides`의 `includes`에 하나씩 뺍니다.
플러그인에 걸리는 파일은 그 플러그인의 `includes`에서 뺍니다. `overrides`는 플러그인에 닿지 않습니다.
규칙을 경고로 낮추면 새 파일도 함께 느슨해집니다.

### 목록의 규칙

| 때 | 하는 일 |
| --- | --- |
| 린트를 처음 켤 때 | 걸리는 파일을 모두 목록에 적습니다. 폴더 전체를 빼지 않습니다 |
| 목록의 파일을 고칠 때 | 규칙에 맞게 고쳤으면 같은 변경에서 목록에서 뺍니다 |
| 새 파일을 만들 때 | 목록에 더하지 않습니다 |
| 옛 폴더의 파일을 역할 폴더로 처음 옮길 때 | 내용을 고치지 않고 옮겨서 걸리면 목록에 더합니다. 목록이 느는 것은 이때뿐입니다 |
| 목록에 있는 파일을 옮길 때 | 목록의 경로도 함께 바꿉니다. 개수는 그대로입니다 |
| 목록이 비었을 때 | 이 규칙은 더 적용되지 않습니다 |

### 옮기기와 고치기

| 변경 | 담는 것 |
| --- | --- |
| 옮기기 | 파일의 자리와 가져오기 경로만 바꿉니다. 함수의 내용을 고치지 않습니다 |
| 고치기 | 한 동작의 SQL과 판단을 층에 맞게 나눕니다. 자리는 바꾸지 않습니다 |

둘을 한 변경에 섞지 않습니다.
옮긴 줄에 고친 줄이 묻혀서 잠금의 순서가 바뀐 것을 리뷰에서 놓칩니다.

**Incorrect 1 (규칙을 경고로 낮춰서 새 파일이 어겨도 검사가 통과합니다):**

<<< ../examples/tooling-shrink-the-exception-list/01-incorrect.json

**Correct 1 (지키지 못하는 파일만 이름으로 빼서 나머지는 바로 막힙니다):**

<<< ../examples/tooling-shrink-the-exception-list/02-correct.json
