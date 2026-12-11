---
title: Draw Flows and Trees as ASCII Text
titleKo: ASCII 글로 그리는 흐름과 트리
impact: HIGH
impactDescription: 렌더링 없이 읽는 설계서에서 흐름과 폴더 구조가 코드나 어긋난 선으로 남지 않고 글 그대로 읽히게 합니다
appliesWhen:
  - 설계서에 조작 흐름이나 요청 순서를 그릴 때
  - 설계서에 폴더나 라우트 트리를 그릴 때
  - 제외: 화면의 모양을 보여 주는 경우
tags: writing, flow, tree, diagram
---

## Draw Flows and Trees as ASCII Text

**Impact: HIGH (렌더링 없이 읽는 설계서에서 흐름과 폴더 구조가 코드나 어긋난 선으로 남지 않고 글 그대로 읽히게 합니다)**

흐름과 트리는 네 칸 들여 쓴 ASCII 글로 그립니다.
설계서는 렌더링하지 않으므로 Mermaid는 그림이 아니라 코드로 남습니다.
선 글자와 화살표 글자는 글꼴에 따라 폭이 달라 줄이 어긋납니다.

### 판단 기준

| 그리는 대상 | 꼴 |
| --- | --- |
| 조작과 결과의 흐름 | `입력 중 --(조회)--> 주소 조건 --> 표 조회`. 조작이나 조건은 `--(라벨)-->` |
| 한 지점에서 갈리는 흐름 | 다음 줄에서 갈리는 지점의 열에 맞춰 `--(409)--->`로 시작 |
| 폴더, 라우트 트리 | `` \|-- `` 가지와 `` `-- `` 마지막 가지. 하위 단계는 `` \| `` 아래로 네 칸 |
| 명령 | 한 줄에 명령 하나. 예: `[ 그림 재생성 명령 ]` |
| 상태 전이 | 흐름이 아니라 `project.txt`의 `Lifecycle` 상태 전이 표 |
| 화면의 모양 | 그리지 않음. 영역 표시 그림 |

### 작성

- 흐름, 트리, 명령은 이름 줄(`[ 조건 반영 흐름 ]`, `[ 파일 구성 ]`) 아래에 네 칸 들여 씁니다.
- 흐름의 화살표는 `-` 둘 이상 뒤에 `>`를 붙여 씁니다. 라벨은 `--(조회)-->`처럼 화살표 안에 둡니다.
- 화살표의 길이는 정해 두지 않습니다. 같은 출발점의 흐름 여러 줄은 대시 수를 늘려 화살표 끝을 맞춥니다.
- `->`와 `<-`는 표 칸에서 값의 방향을 적을 때 씁니다.
- 흐름의 단계에는 상자를 그리지 않고 이름만 적습니다.
- 트리의 설명은 줄 끝에 두고 한 블록 안에서 시작 열을 맞춥니다. 설명 앞에는 ASCII 경로만 둡니다.
- 줄이 120칸을 넘으면 흐름을 두 개의 이름 줄로 나눕니다.

### 관련 규칙

- `writing-lay-out-raw-text-with-boxes-and-name-lines`: 네 칸 들여쓰기와 ASCII 기호
- `writing-show-regions-as-marked-figma-figures`: 화면의 모양을 보여 주는 그림
- `structure-keep-glossary-and-lifecycles-in-the-project-file`: 상태 전이 표

참고: [PEP 12: 네 칸 들여 쓰는 글 그대로의 블록](https://peps.python.org/pep-0012/),
[RFC 7994: 글 형식의 ASCII 그림](https://www.rfc-editor.org/rfc/rfc7994.html#section-3).

**Incorrect 1 (Mermaid 코드는 렌더링하지 않는 설계서에서 그림이 아니라 코드로 남습니다):**

<<< ../examples/writing-draw-flows-and-trees-as-ascii-text/01-incorrect.txt

**Correct 1 (네 칸 들여 쓴 ASCII 화살표로 갈래까지 그립니다):**

<<< ../examples/writing-draw-flows-and-trees-as-ascii-text/02-correct.txt

**Incorrect 2 (선 글자로 그린 트리와 들쭉날쭉한 설명 열은 글꼴에 따라 어긋납니다):**

<<< ../examples/writing-draw-flows-and-trees-as-ascii-text/03-incorrect.txt

**Correct 2 (ASCII 가지로 그리고 설명의 시작 열을 맞춥니다):**

<<< ../examples/writing-draw-flows-and-trees-as-ascii-text/04-correct.txt
