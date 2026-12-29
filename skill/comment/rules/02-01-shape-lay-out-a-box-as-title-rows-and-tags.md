---
title: Lay Out a Box as Title, Rows and Tags
titleKo: 상자의 제목, 이름 줄, 태그 줄
impact: HIGH
impactDescription: 모든 파일의 상자를 같은 차례로 읽고 도구가 모양을 맞춥니다
appliesWhen:
  - 상자를 만들거나 모양을 고칠 때
  - 상자의 제목, 이름 줄, 태그 줄을 추가, 변경, 삭제할 때
requiresSelected: sentence-describe-behavior-and-screen-state, omission-leave-out-what-the-code-shows
tags: comments, boxes
---

## Lay Out a Box as Title, Rows and Tags

**Impact: HIGH (모든 파일의 상자를 같은 차례로 읽고 도구가 모양을 맞춥니다)**

상자는 제목, 이름 줄, 태그 줄의 차례로 적습니다.
첫 줄만 훑어도 무엇의 설명인지 알 수 있습니다.

| 부분 | 기준 |
| --- | --- |
| 위아래 선 | `//` 뒤에 `-`를 채웁니다. 들여 쓴 칸을 포함해 140열에서 끝납니다 |
| 제목 | 첫 줄에 적습니다. 명사로 끝나고 마침표가 없습니다 |
| 이름 줄 | 제목 뒤에 빈 `//` 줄 하나를 두고 적습니다. 코드에 있는 차례를 따릅니다 |
| 태그 줄 | 이름 줄 뒤에 빈 `//` 줄 하나를 두고 적습니다 |
| 설명의 열 | 가장 긴 이름이나 태그의 두 칸 뒤에서 시작합니다. 이름 줄과 태그 줄은 따로 맞춥니다 |
| 줄의 너비 | 들여 쓴 칸을 포함해 140열까지입니다. 한글은 2열로 계산합니다 |

- 제목만 있는 상자는 두지 않습니다. 이름 줄이나 태그 줄을 하나 이상 적습니다.
- 상자의 위에는 빈 줄 하나를 두고, 상자와 선언 사이에는 빈 줄을 두지 않습니다.
- 선의 길이와 열은 손으로 맞추지 않습니다. `check.mjs --fix`가 맞춥니다.
- CSS의 상자는 `css-put-one-box-at-the-top-of-the-file`이 정합니다.

**Incorrect 1 (선이 짧고 제목이 문장이며, 빈 줄이 없고 태그의 차례와 열이 다릅니다):**

<<< ../examples/shape-lay-out-a-box-as-title-rows-and-tags/01-incorrect.ts

**Correct 1 (제목, 빈 줄, 태그 줄의 차례로 적고 열을 맞춥니다):**

<<< ../examples/shape-lay-out-a-box-as-title-rows-and-tags/02-correct.ts
