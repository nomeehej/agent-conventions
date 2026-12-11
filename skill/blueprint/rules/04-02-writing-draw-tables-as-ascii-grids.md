---
title: Draw Tables as ASCII Grids
titleKo: ASCII 격자로 그리는 표
impact: HIGH
impactDescription: 렌더링 없이 읽어도 칸이 어긋나지 않는 표로 항목과 값을 같은 열에서 맞춰 읽게 합니다
appliesWhen:
  - 설계서에 표를 그리거나 표의 칸과 행을 고칠 때
  - 설계서 표의 줄이 120칸을 넘을 때
tags: writing, table, grid, plain-text
---

## Draw Tables as ASCII Grids

**Impact: HIGH (렌더링 없이 읽어도 칸이 어긋나지 않는 표로 항목과 값을 같은 열에서 맞춰 읽게 합니다)**

설계서의 표는 `+---+` 줄과 세로줄로 감싼 격자로 그리고 칸 폭은 한글을 두 칸으로 세어 맞춥니다.
세로줄만 쓰는 Markdown 표는 렌더링하지 않으면 칸이 맞지 않아 글 그대로 읽을 수 없기 때문입니다.

### 구성

| 줄 | 모양 |
| --- | --- |
| 위아래 테두리 | 칸 경계마다 `+`를 두고 그 사이를 `-`로 채운 줄 |
| 표 머리 | 칸 이름 한 줄 |
| 머리 아래 | `-` 대신 `=`로 채운 `+===+` 줄 |
| 행 | 칸 안쪽 좌우에 빈칸 하나. 글은 왼쪽 맞춤이고 남는 칸은 빈칸 |
| 항목 사이 | 한 항목이 여러 줄인 표만 항목 사이마다 `+---+` 줄. 모든 항목이 한 줄이거나 항목이 하나뿐이면 두지 않음 |

칸 폭은 그 칸에서 가장 긴 글의 폭에 좌우 빈칸 하나씩을 더한 폭입니다.
한글은 두 칸, ASCII 글자는 한 칸으로 셉니다.

### 판단 기준

| 경우 | 처리 |
| --- | --- |
| 한 칸에 사실이 여럿 | 다음 줄에 이어 쓰고 첫 칸을 비움. 첫 칸이 빈 줄은 윗줄 항목에 이어지는 줄 |
| 이어지는 줄이 있는 항목이 하나라도 있음 | 표 전체의 항목 사이에 `+---+` 줄 |
| 값이 없는 칸 | `-`. 이어지는 줄의 빈칸은 값 없음이 아니라 윗줄의 계속 |
| 첫 칸이 같고 다른 칸의 값으로 갈리는 서로 다른 항목 | 행을 나누고 첫 칸을 다시 적음. 예: `[ 상태별 화면 ]`의 구역 칸 |
| 한 항목의 사실을 여러 행으로 나누려 함 | 첫 칸을 되풀이하지 않고 이어지는 줄로 씀 |
| 줄이 120칸을 넘음 | 긴 칸의 글을 여러 줄로 나눔. 그래도 넘으면 `항목`, `내용` 두 칸의 세로 표로 바꿈 |
| 표를 소개하는 문장 | 두지 않음. 이름 줄이 표의 이름 |

### 유의 사항

- 표는 이름 줄 아래 빈 줄 하나 뒤에 첫 칸에서 시작합니다.
- 칸의 글은 짧은 명사구로 씁니다.
- 검사 스크립트 `check.mjs`가 있으면 `--align`으로 칸 폭을 다시 맞춥니다.

### 관련 규칙

- `writing-lay-out-raw-text-with-boxes-and-name-lines`: 이름 줄과 표 앞뒤의 빈 줄
- `writing-write-only-what-tables-cannot-show`: 표 칸의 글과 표를 되풀이하지 않는 설명

빈 칸의 표시 `-`와 소개 문장을 두지 않는 방식은 우리 선택입니다.
아래 문서와 맞는 부분은 행을 가리키는 값을 맨 왼쪽 칸에 두는 방식과 칸을 비워 두지 않는 방식입니다.

참고: [Microsoft Writing Style Guide: 표](https://learn.microsoft.com/en-us/style-guide/scannable-content/tables).

**Incorrect 1 (Markdown 표는 글 그대로 읽으면 칸이 맞지 않고 값이 없는 칸이 비어 있습니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/01-incorrect.txt

**Correct 1 (격자로 그리고 값이 없는 칸에 `-`를 적습니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/02-correct.txt

**Incorrect 2 (한글을 한 칸으로 세어 채우면 고정폭 글꼴에서 세로줄이 어긋납니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/03-incorrect.txt

**Correct 2 (한글을 두 칸으로 세어 칸 폭을 맞춥니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/04-correct.txt

**Incorrect 3 (한 항목의 사실마다 번호와 구성 요소를 되풀이해 항목이 몇 개인지 읽기 어렵습니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/05-incorrect.txt

**Correct 3 (첫 칸을 비운 이어지는 줄로 쓰고 항목 사이에 `+---+` 줄을 둡니다):**

<<< ../examples/writing-draw-tables-as-ascii-grids/06-correct.txt
