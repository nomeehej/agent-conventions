---
title: Divide Sections with Headings and Name Lines
titleKo: 세 단계 제목과 이름 줄로 나누는 절
impact: HIGH
impactDescription: 제목이 목차와 링크가 되고 표와 목록마다 이름이 있어 그려진 화면에서도 글 그대로에서도 찾는 위치를 바로 알게 합니다
appliesWhen:
  - 설계서에 문서 제목, 대분류, 중분류, 이름 줄을 쓸 때
  - 설계서의 빈 줄, 목록, 코드 블록, 기호를 고칠 때
  - 제외: 표의 칸과 행만 고치는 경우
tags: writing, layout, markdown, heading
---

## Divide Sections with Headings and Name Lines

**Impact: HIGH (제목이 목차와 링크가 되고 표와 목록마다 이름이 있어 그려진 화면에서도 글 그대로에서도 찾는 위치를 바로 알게 합니다)**

설계서의 절은 세 단계 제목과 이름 줄로 나누고 그 사이를 빈 줄 하나로 띄웁니다.
제목은 다른 절에서 링크로 가리키는 자리이고, 이름 줄은 제목 아래의 표나 목록 하나를 부르는 이름이기 때문입니다.

### 구성

| 단계 | 모양 | 이름 |
| --- | --- | --- |
| 문서 제목 | `# 쿠폰 목록 화면 설계서`. 파일의 첫 줄에 하나 | 화면이나 프로젝트의 이름과 문서 종류 |
| 대분류 | `## Screen` | 영어 이름 |
| 중분류 | `### Filter bar`, `### usage-no-limit` | 영어 이름. 질의 카드는 질의 id |
| 이름 줄 | `**조건 반영 흐름**`처럼 굵은 글씨만 있는 한 줄 | 한국어 명사구. 백틱으로 감싼 코드를 넣을 수 있음 |

표, 목록, 흐름, 트리, 명령마다 바로 앞에 이름 줄을 하나씩 둡니다.
설명 문단, 구역 그림, 질의 카드의 질문 줄에는 이름 줄을 두지 않습니다. 모양만으로 무엇인지 드러나기 때문입니다.

### 줄과 빈 줄

| 대상 | 규칙 |
| --- | --- |
| 빈 줄 | 제목, 이름 줄, 문단, 그림, 표, 목록, 코드 블록 사이마다 하나. 목록 항목 사이에는 없음 |
| 문단 | 한 문단이 한 줄. 문장마다 줄을 바꾸거나 폭에 맞춰 나누지 않음 |
| 목록 | `- `로 시작. 하위 항목은 두 칸 들여 씀 |
| 코드 블록 | 여는 줄에 언어를 적음. 흐름은 `mermaid`, 트리는 `text`, 명령은 `bash` |
| 줄 끝 | 공백 없음. 파일은 줄바꿈 하나로 끝남 |

### 번호와 기호

| 대상 | 규칙 |
| --- | --- |
| 제목의 번호 | 붙이지 않음. 절을 더하거나 옮길 때마다 번호가 바뀌어 그 절을 가리키는 링크가 끊김 |
| 가로줄 | 쓰지 않음. 글 바로 아래의 `---`는 그 글을 제목으로 바꿈 |
| HTML 태그 | `<br>`, `<details>`를 쓰지 않음. `<id>`처럼 꺾쇠로 감싼 영문은 태그로 읽혀 사라지므로 백틱으로 감쌈 |
| 물결표 | 한 줄에 하나만. GitHub는 `10~20, 30~40`에서 물결표 사이를 취소선으로 그림 |
| 화살표 | 표 칸에서 값의 방향은 `→`, `←`. 흐름은 Mermaid로 그림 |
| 나열 | 쉼표. 가운뎃점과 줄표는 쓰지 않음 |

### 유의 사항

- 제목은 `###`까지만 씁니다. `####`로 표의 이름을 쓰면 개요에 표 이름까지 섞여 `목차`와 달라집니다.
- 대분류 사이를 넓히려고 빈 줄을 더하지 않습니다. 빈 줄의 수는 그려진 화면에 나타나지 않습니다.

### 관련 규칙

- `writing-write-one-fact-per-table-row`: 표의 행과 칸
- `writing-draw-flows-with-mermaid-and-trees-as-text`: 코드 블록에 적는 흐름과 트리
- `writing-link-section-names-and-keep-node-ids`: 제목을 가리키는 링크
- `structure-order-screen-docs-for-two-readers`: 화면 설계서의 대분류 순서

제목에 번호를 붙이지 않는 것과 이름 줄을 굵은 글씨로 쓰는 것은 우리 선택입니다.
아래 문서와 맞는 부분은 하나뿐인 문서 제목, 겹치지 않는 제목 이름, 제목 앞뒤의 빈 줄, HTML을 쓰지 않는 방식입니다.

참고: [Google 스타일 가이드: Markdown 제목](https://google.github.io/styleguide/docguide/style.html#headings),
[Google 스타일 가이드: HTML](https://google.github.io/styleguide/docguide/style.html#strongly-prefer-markdown-to-html).

**Incorrect 1 (제목에 번호를 붙이고 이름 줄까지 제목으로 써서 개요에 표 이름이 섞이고 번호가 바뀌면 링크가 끊깁니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/01-incorrect.markdown

**Correct 1 (번호 없는 세 단계 제목으로 나누고 표와 흐름에는 굵은 글씨의 이름 줄을 둡니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/02-correct.markdown

**Incorrect 2 (글자로 그린 상자와 대괄호 이름은 Markdown에서 제목이 되지 않아 목차와 링크로 찾을 수 없습니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/03-incorrect.markdown

**Correct 2 (중분류는 제목으로, 표의 이름은 이름 줄로 씁니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/04-correct.markdown

**Incorrect 3 (HTML로 접고 줄을 바꾸며 글 아래의 가로줄이 마지막 문장을 제목으로 바꿉니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/05-incorrect.markdown

**Correct 3 (HTML과 가로줄 없이 문단과 목록만으로 씁니다):**

<<< ../examples/writing-divide-sections-with-headings-and-name-lines/06-correct.markdown
