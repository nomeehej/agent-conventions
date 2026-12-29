---
title: Draw Flows with Mermaid and Trees as Text
titleKo: Mermaid로 그리는 흐름과 글로 그리는 트리
impact: HIGH
impactDescription: 갈라지는 흐름을 글자 칸에 맞춰 그리다 어긋나는 일과 폴더 구조가 한 문단으로 뭉개지는 일을 막습니다
appliesWhen:
  - 설계서에 조작 흐름이나 요청 순서를 그릴 때
  - 설계서에 폴더나 라우트 트리, 명령을 적을 때
  - 제외: 화면의 모양을 보여 주는 경우
tags: writing, flow, tree, diagram, mermaid
---

## Draw Flows with Mermaid and Trees as Text

**Impact: HIGH (갈라지는 흐름을 글자 칸에 맞춰 그리다 어긋나는 일과 폴더 구조가 한 문단으로 뭉개지는 일을 막습니다)**

흐름은 `mermaid` 코드 블록으로, 폴더와 라우트 트리는 `text` 코드 블록으로 그립니다.
한글은 글꼴마다 폭이 달라 글자로 그린 갈래의 열이 어긋납니다. 트리는 줄 앞에 가지만 있어 어긋나지 않습니다.

### 판단 기준

| 그리는 대상 | 꼴 |
| --- | --- |
| 조작과 결과의 흐름 | Mermaid `flowchart LR`. 조작이나 조건은 `-- 조회 -->`처럼 화살표의 라벨 |
| 한 지점에서 갈리는 흐름 | 같은 노드에서 라벨이 다른 화살표를 여럿 그림 |
| 폴더, 라우트 트리 | `text` 코드 블록. 가지는 `├──`, 마지막 가지는 `└──` |
| 명령 | `bash` 코드 블록. 한 줄에 명령 하나. 예: `그림 재생성 명령` |
| 상태 전이 | 흐름이 아니라 `project.md`의 `Lifecycle` 상태 전이 표 |
| 화면의 모양 | 그리지 않음. 영역 표시 그림 |

### 작성

- 코드 블록 앞에는 `**조건 반영 흐름**`, `**파일 구성**` 같은 이름 줄을 둡니다.
- 노드의 글은 `a["작업 버튼"]`처럼 큰따옴표로 감쌉니다. 괄호나 쉼표가 있어도 그려지기 때문입니다.
- 노드에는 단계 이름만 적고 모양과 색은 바꾸지 않습니다.
- 한 이름 줄의 흐름은 그림 하나입니다. 출발점이 다른 흐름은 이름 줄을 나눕니다.
- 트리의 첫 줄에는 맨 위 폴더의 경로를 적습니다.
- 트리의 설명은 줄 끝에 `# 설명`으로 두고 한 블록 안에서 시작 열을 맞춥니다. 설명 앞에는 영문 경로만 둡니다.

### 관련 규칙

- `writing-divide-sections-with-headings-and-name-lines`: 이름 줄과 코드 블록의 언어
- `writing-show-regions-as-marked-figma-figures`: 화면의 모양을 보여 주는 그림
- `structure-keep-glossary-and-lifecycles-in-the-project-file`: 상태 전이 표

참고: [Mermaid 문서: 흐름도](https://mermaid.js.org/syntax/flowchart.html),
[GitHub 문서: 글쓰기와 서식](https://docs.github.com/en/get-started/writing-on-github).

**Incorrect 1 (글자로 그린 갈래는 한글의 폭이 달라지면 화살표의 출발점이 어긋납니다):**

<<< ../examples/writing-draw-flows-with-mermaid-and-trees-as-text/01-incorrect.markdown

**Correct 1 (Mermaid로 그리고 조건을 화살표의 라벨로 적습니다):**

<<< ../examples/writing-draw-flows-with-mermaid-and-trees-as-text/02-correct.markdown

**Incorrect 2 (코드 블록 없이 적은 트리는 그려질 때 줄바꿈이 사라져 한 문단이 됩니다):**

<<< ../examples/writing-draw-flows-with-mermaid-and-trees-as-text/03-incorrect.markdown

**Correct 2 (`text` 코드 블록에 그리고 설명의 시작 열을 맞춥니다):**

<<< ../examples/writing-draw-flows-with-mermaid-and-trees-as-text/04-correct.markdown
