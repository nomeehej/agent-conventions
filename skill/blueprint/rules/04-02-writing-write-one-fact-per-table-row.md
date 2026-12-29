---
title: Write One Fact per Table Row
titleKo: 한 행에 사실 하나인 표
impact: HIGH
impactDescription: 한 칸에 몰아 적은 사실과 뜻을 알 수 없는 빈 칸을 없애 항목과 값을 한눈에 읽고 고친 사실만 비교하게 합니다
appliesWhen:
  - 설계서에 표를 만들거나 표의 칸과 행을 고칠 때
  - 설계서의 표 한 칸에 사실을 둘 이상 적으려 할 때
tags: writing, table, markdown
---

## Write One Fact per Table Row

**Impact: HIGH (한 칸에 몰아 적은 사실과 뜻을 알 수 없는 빈 칸을 없애 항목과 값을 한눈에 읽고 고친 사실만 비교하게 합니다)**

설계서의 표는 Markdown 표로 쓰고 한 행에 사실을 하나만 적습니다.
Markdown 표의 한 행은 글 한 줄이기 때문입니다.
사실을 한 칸에 몰아 적으면 줄이 길어지고, 고친 뒤에 어느 사실이 바뀌었는지 보이지 않습니다.

### 구성

| 줄 | 모양 |
| --- | --- |
| 표 머리 | 칸 이름 한 줄 |
| 구분 줄 | 표 머리 바로 아래에 칸마다 `---` |
| 행 | 칸 수가 표 머리와 같음. 칸 안쪽 좌우에 빈칸 하나 |

칸 폭을 맞추려고 빈칸을 더 넣지 않습니다. 한 칸을 고칠 때마다 표 전체를 다시 맞춰야 하기 때문입니다.

### 판단 기준

| 경우 | 처리 |
| --- | --- |
| 한 항목에 사실이 여럿 | 다음 행에 이어 쓰고 첫 칸을 비움. 첫 칸이 빈 행은 윗행의 항목에 이어지는 행 |
| 값이 없는 칸 | `-`. 이어지는 행의 빈칸은 값 없음이 아니라 윗행의 계속 |
| 첫 칸이 같고 다른 칸의 값으로 갈리는 서로 다른 항목 | 행을 나누고 첫 칸을 다시 적음. 예: `상태별 화면`의 구역 칸 |
| 한 항목의 사실을 여러 행으로 나누려 함 | 첫 칸을 되풀이하지 않고 이어지는 행으로 씀 |
| 칸 안에서 줄을 바꾸려 함 | `<br>`을 쓰지 않고 이어지는 행으로 씀 |
| 대상 하나의 속성을 적음 | `항목`, `내용` 두 칸의 표. 예: `문서 정보`, `질의 정보` |
| 표를 소개하는 문장 | 두지 않음. 이름 줄이 표의 이름 |

### 유의 사항

- 표는 이름 줄 아래 빈 줄 하나 뒤에 둡니다.
- 표 뒤에도 빈 줄을 하나 둡니다. 빈 줄이 없으면 다음 글이 표의 행으로 들어갑니다.
- 칸 안의 세로줄은 백틱 안에서도 앞에 `\`를 붙입니다. 붙이지 않으면 칸이 나뉩니다.
- 칸의 글은 짧은 명사구로 씁니다.

### 관련 규칙

- `writing-divide-sections-with-headings-and-name-lines`: 이름 줄과 표 앞뒤의 빈 줄
- `writing-write-only-what-tables-cannot-show`: 표 칸의 글과 표를 되풀이하지 않는 설명

이어지는 행, 빈 칸의 표시 `-`, 소개 문장을 두지 않는 방식은 우리 선택입니다.
아래 문서와 맞는 부분은 행을 가리키는 값을 맨 왼쪽 칸에 두는 방식과 칸을 비워 두지 않는 방식입니다.

참고: [GFM 명세: 표](https://github.github.com/gfm/#tables-extension-),
[Microsoft Writing Style Guide: 표](https://learn.microsoft.com/en-us/style-guide/scannable-content/tables).

**Incorrect 1 (값이 없는 칸을 비워 두어 문구가 없는 것인지 아직 적지 않은 것인지 알 수 없습니다):**

<<< ../examples/writing-write-one-fact-per-table-row/01-incorrect.markdown

**Correct 1 (값이 없는 칸에 `-`를 적습니다):**

<<< ../examples/writing-write-one-fact-per-table-row/02-correct.markdown

**Incorrect 2 (한 칸에 사실을 `<br>`로 몰아 적어 줄이 길어지고 HTML을 그리지 않는 곳에서는 태그가 글자로 남습니다):**

<<< ../examples/writing-write-one-fact-per-table-row/03-incorrect.markdown

**Correct 2 (사실마다 행을 나누고 이어지는 행의 첫 칸을 비웁니다):**

<<< ../examples/writing-write-one-fact-per-table-row/04-correct.markdown

**Incorrect 3 (한 항목의 사실마다 번호와 구성 요소를 되풀이해 항목이 몇 개인지 읽기 어렵습니다):**

<<< ../examples/writing-write-one-fact-per-table-row/05-incorrect.markdown

**Correct 3 (번호와 구성 요소는 항목의 첫 행에만 적습니다):**

<<< ../examples/writing-write-one-fact-per-table-row/06-correct.markdown
