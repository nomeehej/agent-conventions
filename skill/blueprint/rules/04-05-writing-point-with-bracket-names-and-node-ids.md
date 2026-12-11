---
title: Point with Bracket Names and Node Ids
titleKo: 대괄호 이름과 노드 id로 가리키는 참조
impact: HIGH
impactDescription: 번호나 링크 대신 절 이름으로 가리켜 절을 옮기거나 더해도 참조가 그대로이고 글 검색으로 바로 찾게 합니다
appliesWhen:
  - 설계서에서 다른 절, 다른 파일의 절, 질의 카드를 가리킬 때
  - 설계서에 Figma 노드, 근거 자료, 파일 경로를 적을 때
tags: writing, reference, figma, citation
---

## Point with Bracket Names and Node Ids

**Impact: HIGH (번호나 링크 대신 절 이름으로 가리켜 절을 옮기거나 더해도 참조가 그대로이고 글 검색으로 바로 찾게 합니다)**

다른 절은 `[Filter bar]`처럼 절 이름을 대괄호로 감싸 가리킵니다.
설계서는 렌더링하지 않아 링크를 누를 수 없고 절 번호는 절을 더하거나 옮기면 바뀌기 때문입니다.

| 대상 | 쓰는 법 |
| --- | --- |
| 같은 파일의 절 | `[Filter bar]`. 대문자와 소문자는 가리지 않음 |
| 다른 파일의 절 | 파일 이름을 앞에 둔 `` `project.txt` [Roles] `` |
| 질의 카드 | `[usage-no-limit]`. 다른 파일의 카드는 `` `project.txt` [list-state-in-url] `` |
| 답을 기다리는 값 | 값 뒤에 `Fallback [usage-no-limit]` |
| 시나리오 | ID 글자 그대로 `CPL-016` |
| Figma 노드 | 표의 `Figma` 칸에 노드 id `20:112`. 링크로 만들지 않음. 노드가 둘 이상이면 줄마다 하나 |
| 근거 자료 | 본문에는 `Figma 12-08`, `spec 12-01`처럼 자료 이름과 날짜. 파일과 버전은 `Sources`의 `[ 참조 자료 ]` 표 |

### 관련 정의

화면 설계서에서 프로젝트 설계서의 절을 가리키는 줄은 그 절의 `[ 관련 정의 ]` 목록에 모읍니다.
역할, 용어, 상태 전이, 제약은 프로젝트 설계서에 한 번만 적고 화면 설계서는 가리키기만 하기 때문입니다.
목록 항목은 ``역할의 정의: `project.txt` [Roles]``처럼 `항목: 파일 [절]` 꼴로 씁니다.

### 유의 사항

- Markdown 링크와 주소를 쓰지 않습니다.
- `5.2절`, `IV.2`처럼 번호로 가리키지 않습니다. 번호는 목차와 상자 제목에만 둡니다.
- 가리키는 대괄호 안에는 빈칸을 두지 않습니다. 안쪽에 빈칸이 있는 `[ 이름 ]`은 이름 줄이기 때문입니다.
- 표 한 칸에 표 이름이나 행 번호를 더할 때는 `[Coupons table] 3번 사용 현황`처럼 절 이름 뒤에 둡니다.

### 관련 규칙

- `structure-keep-glossary-and-lifecycles-in-the-project-file`: 프로젝트 설계서에 한 번만 적는 정의
- `writing-show-regions-as-marked-figma-figures`: 그림의 경로와 출처를 적는 `[ 그림 ]` 줄

절 이름으로 가리키는 방식은 우리 선택입니다.
아래 문서와 맞는 부분은 글 그대로 읽는 문서에서 기호로 감싼 이름으로 다른 곳을 가리키는 방식입니다.

참고: [Vim 도움말 작성법](https://vimhelp.org/helphelp.txt.html#help-writing).

**Incorrect 1 (Figma 칸에 링크와 판을 적고 규칙 칸에서 절 번호로 가리킵니다):**

<<< ../examples/writing-point-with-bracket-names-and-node-ids/01-incorrect.txt

**Correct 1 (Figma 칸에는 노드 id만 두고 절과 질의는 대괄호 이름으로 가리킵니다):**

<<< ../examples/writing-point-with-bracket-names-and-node-ids/02-correct.txt

**Incorrect 2 (프로젝트 설계서의 절을 장 번호와 풀어 쓴 문장으로 가리킵니다):**

<<< ../examples/writing-point-with-bracket-names-and-node-ids/03-incorrect.txt

**Correct 2 (가리키는 줄을 `[ 관련 정의 ]` 목록에 파일과 절 이름으로 모읍니다):**

<<< ../examples/writing-point-with-bracket-names-and-node-ids/04-correct.txt
