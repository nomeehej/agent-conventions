---
title: Lay Out Raw Text with Boxes and Name Lines
titleKo: 제목 상자와 이름 줄로 짜는 글 그대로의 배치
impact: HIGH
impactDescription: 렌더링 없이 고정폭 글꼴로 읽는 설계서에서 절의 단계와 경계가 상자 높이와 빈 줄 수로 한눈에 보이게 합니다
appliesWhen:
  - 설계서에 문서 제목, 대분류, 중분류, 이름 줄을 쓸 때
  - 설계서의 빈 줄, 폭, 들여쓰기, 기호를 고칠 때
  - 제외: 격자 표의 칸만 고치는 경우
tags: writing, layout, plain-text, box
---

## Lay Out Raw Text with Boxes and Name Lines

**Impact: HIGH (렌더링 없이 고정폭 글꼴로 읽는 설계서에서 절의 단계와 경계가 상자 높이와 빈 줄 수로 한눈에 보이게 합니다)**

설계서의 절은 제목 상자와 이름 줄로 나누고 그 사이를 정해진 수의 빈 줄로 띄웁니다.
설계서는 렌더링하지 않고 한글이 영문 두 칸 폭인 고정폭 글꼴(예: D2Coding)로 글 그대로 읽기 때문입니다.
Markdown 문법(`#` 제목, 굵은 글씨, 세로줄 표, 코드 펜스, 링크, HTML)은 쓰지 않습니다.
Markdown과 닮은 표시는 코드 이름과 값을 감싸는 백틱과 질의 카드의 질문 줄 `> `만 씁니다.

### 구성

| 단계 | 모양 | 줄 수 | 이름 |
| --- | --- | --- | --- |
| 문서 제목 | 120칸 `=` 줄 둘, 빈 상자 줄 둘, 제목 줄, 빈 상자 줄 둘, 120칸 `=` 줄 둘. 옆선도 `=` | 9 | `쿠폰 목록 화면 설계서`, `쿠폰 콘솔 프로젝트 설계서` |
| 대분류 | 120칸 `=` 줄, 빈 상자 줄 둘, 제목 줄, 빈 상자 줄 둘, 120칸 `=` 줄. 옆선도 `=` | 7 | 로마 숫자와 대문자 영어. `V. SCREEN` |
| 중분류 | 양 끝이 `+`인 120칸 `-` 줄, 빈 상자 줄, 제목 줄, 빈 상자 줄, 같은 `-` 줄. 옆선은 세로줄 | 5 | 번호와 영어 이름. `V.1 Filter bar`, `IV.1 usage-no-limit` |
| 이름 줄 | 상자 없이 첫 칸에서 시작하는 `[ 이름 ]` 한 줄. 대괄호 안쪽에 빈칸 하나 | 1 | 한국어 명사구. `[ 조건 반영 흐름 ]`. 백틱으로 감싼 코드를 넣을 수 있음 |

상자 제목은 상자의 가운데에 둡니다.
120칸에서 옆선 두 칸과 제목 폭을 뺀 나머지를 반으로 나눠 왼쪽에 두고, 남는 한 칸은 오른쪽에 둡니다.
제목 폭은 한글을 두 칸, ASCII 글자를 한 칸으로 셉니다.
상자 아래의 내용(문단, 목록, 표, 그림, 흐름, 트리, 명령)마다 이름 줄을 하나씩 둡니다.

### 빈 줄

| 위치 | 빈 줄 |
| --- | --- |
| 문서 제목 상자 뒤 | 둘 |
| 대분류 상자 앞 | 빈 줄 열, 120칸 `-` 가로줄, 빈 줄 열 |
| 대분류 상자 뒤 | 둘 |
| 중분류 상자 앞 | 다섯. 대분류 상자 바로 뒤면 둘 |
| 중분류 상자 뒤 | 하나 |
| 이름 줄 앞 | 둘. 상자 바로 뒤면 그 상자 뒤의 빈 줄 수 |
| 이름 줄 뒤 | 하나 |
| 문단 사이 | 하나 |
| 목록 항목 사이 | 없음 |
| 파일 끝 | 없음. 마지막 줄 뒤 줄바꿈 하나로 끝냄 |

### 폭, 들여쓰기, 번호

| 항목 | 규칙 |
| --- | --- |
| 폭 | 제목 상자, 가로줄, 표는 120칸까지. 문단과 목록은 100칸에서 띄어쓰기 자리로 줄을 바꿈. 흐름, 트리, 명령은 들여쓰기를 넣어 120칸까지이고 더 긴 명령은 줄 끝 `\`로 나눔 |
| 들여쓰기 | 이름 줄, 문단, 목록, 표는 첫 칸에서 시작. 흐름, 트리, 명령만 네 칸 들여 씀. 목록 항목의 이어지는 줄은 두 칸 |
| 번호 | 대분류는 ASCII 글자 `I`, `V`, `X`로 쓴 로마 숫자. 중분류는 `V.1`. 두지 않는 대분류가 있으면 뒤 번호를 당겨 빈 번호를 남기지 않음. 다른 절을 가리킬 때는 번호 대신 이름 |
| 줄 끝 | 공백 없음. 내용 끝에 닫는 가로줄 없음 |

### 기호

구조를 그리는 기호는 ASCII만 씁니다.
Unicode의 East Asian Width가 A(Ambiguous)인 글자는 글꼴에 따라 한 칸이나 두 칸이 되어 그 뒤의 칸이 어긋나기 때문입니다.

| 구분 | 쓰는 기호 | 쓰지 않는 글자 |
| --- | --- | --- |
| 화살표 | 흐름은 `-` 둘 이상과 `>`. `-->`, `--(조회)-->`. 표 칸의 값 방향은 `->`, `<-` | `→`, `←`, `↔` |
| 선과 상자 | `-`, `=`, `+`, 세로줄 | `─`, `│`, `┌` |
| 표시 | 대괄호, `-` 목록 | `■`, `●`, `※`, `★` |
| 나열과 번호 | 쉼표, `I`, `V`, `X` | `·`, `—`, `–`, `Ⅴ` |

### 유의 사항

- 상자는 대분류와 중분류의 제목에만 그립니다. 이름 줄에는 상자를 그리지 않습니다.
- 이름 줄은 가운데로 옮기지 않습니다. 첫 칸에 두어야 상자 제목과 구분됩니다.
- 상자 폭은 제목 길이와 관계없이 모두 120칸입니다.
- 검사 스크립트 `check.mjs`가 있으면 `--align`으로 상자 폭과 가운데 맞춤을 다시 맞춥니다.

### 관련 규칙

- `writing-draw-tables-as-ascii-grids`: 격자 표의 테두리와 칸 폭
- `writing-draw-flows-and-trees-as-ascii-text`: 네 칸 들여 쓰는 흐름과 트리
- `structure-order-screen-docs-for-two-readers`: 화면 설계서의 대분류 순서

폭 120칸과 빈 줄의 수는 우리 선택입니다.
아래 문서와 맞는 부분은 고정 줄 폭, 첫 칸에서 시작하는 제목, 기호 줄로 나누는 절입니다.
글꼴에 따라 폭이 달라지는 글자의 정의는 UAX #11에 있습니다.

참고: [RFC 7994: 줄 길이](https://www.rfc-editor.org/rfc/rfc7994.html#section-4.3),
[PEP 12: 제목과 빈 줄](https://peps.python.org/pep-0012/),
[Vim 도움말 작성법](https://vimhelp.org/helphelp.txt.html#help-writing),
[UAX #11: Ambiguous 글자](https://www.unicode.org/reports/tr11/#Ambiguous).

**Incorrect 1 (Markdown 제목과 굵은 글씨는 렌더링하지 않으면 기호로 남고 절의 단계가 보이지 않습니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/01-incorrect.txt

**Correct 1 (문서 제목, 대분류, 중분류를 상자 높이로 나누고 이름 줄과 정해진 빈 줄로 내용을 띄웁니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/02-correct.txt

**Incorrect 2 (작은 이름에 상자를 그리고 이름 줄을 가운데로 옮기며 내용마다 닫는 가로줄을 긋습니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/03-incorrect.txt

**Correct 2 (이름 줄은 첫 칸에 두고 닫는 줄 없이 빈 줄 수로만 내용을 나눕니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/04-correct.txt

**Incorrect 3 (상자 폭을 제목에 맞추고 본문을 들여 쓰며 화살표 글자를 씁니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/05-incorrect.txt

**Correct 3 (120칸 상자, 첫 칸의 본문, 네 칸 들여 쓴 ASCII 흐름으로 씁니다):**

<<< ../examples/writing-lay-out-raw-text-with-boxes-and-name-lines/06-correct.txt
