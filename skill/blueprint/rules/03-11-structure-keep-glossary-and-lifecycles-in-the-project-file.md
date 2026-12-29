---
title: Keep Glossary and Lifecycles in the Project File
titleKo: 프로젝트 설계서의 용어집과 상태 전이
impact: MEDIUM
impactDescription: 같은 도메인 말이 파일마다 다르게 정의되는 일과 엔티티의 상태 전이가 화면 설계서마다 다르게 적히는 일을 막습니다
appliesWhen:
  - 프로젝트 설계서에 도메인 용어나 엔티티의 상태 전이를 적을 때
  - 화면 설계서에 도메인 용어의 뜻이나 상태가 바뀌는 조건을 적으려 할 때
tags: structure, domain, glossary, lifecycle
---

## Keep Glossary and Lifecycles in the Project File

**Impact: MEDIUM (같은 도메인 말이 파일마다 다르게 정의되는 일과 엔티티의 상태 전이가 화면 설계서마다 다르게 적히는 일을 막습니다)**

도메인 말의 뜻은 `project.md` `Domain`의 `Glossary`에, 엔티티의 상태와 전이는 `Lifecycle`에 한 번만 적습니다.
화면 설계서는 `관련 정의` 목록에서 `[project.md Lifecycle](project.md#lifecycle)`처럼 가리키기만 합니다.
용어는 화면 설계서에서 다시 정의하지 않습니다.
말의 뜻이 한곳에 있어야 사람과 코드를 같은 말로 부를 수 있기 때문입니다.

### 구성

| 중분류 | 내용 |
| --- | --- |
| `Glossary` | `용어` 표 용어, 뜻, 코드. 용어는 화면과 대화에서 쓰는 말, 코드는 코드 이름 |
| `Lifecycle` | 엔티티마다 상태 표와 상태 전이 표. 예: `쿠폰 상태`, `쿠폰 상태 전이` |

| 표 | 칸 |
| --- | --- |
| 상태 표 | 상태, 코드, 비고. 코드는 서버가 주는 상태 값 |
| 상태 전이 표 | 이전 상태, 다음 상태, 계기, 주체, 출처 |

상태 그림은 그리지 않고 두 표로만 적습니다.

### 판단 기준

| 적으려는 내용 | 처리 |
| --- | --- |
| 화면 설계서에서 쓰는 도메인 말 | 처음 쓰는 중분류의 `관련 정의`에서 `Glossary`를 가리킴. 뜻은 다시 적지 않음 |
| 서버가 가진 엔티티의 상태와 전이 | `Lifecycle` |
| 화면이 가진 UI 상태 키. 정렬, 조건, 페이지 | 화면 설계서의 `State`. `Lifecycle`에 두지 않음 |

### 유의 사항

- 상태 전이 표는 상태 사이의 전이마다 한 행입니다.
- 이전 상태와 다음 상태 칸은 상태 표의 코드 값입니다.
- 엔티티를 만드는 전이는 이전 상태를 `-`로 둡니다.
- 더 바뀌지 않는 최종 상태는 상태 표의 비고에 `최종 상태`로 적습니다.
- 계기는 `일시 중지`, `기간 종료`처럼 짧은 명사구입니다.
- 주체는 `Roles`의 코드나 `시스템`입니다.
- 출처에는 근거 자료와 판을 적습니다.
- 근거 자료가 정하지 않은 상태나 전이는 표에 넣지 않고 `project.md`의 `Questions`에 질의 카드로 남깁니다.
- 그 질의에 Fallback이 있으면 Fallback 선택지대로 행을 두고 값 뒤에 `Fallback [id](#id)`를 붙입니다.
- 화면의 조건 값이 엔티티 상태이면 `State`는 값을 다시 나열하지 않고 `Lifecycle`을 가리킵니다.

### 관련 규칙

- `writing-link-section-names-and-keep-node-ids`: 출처 칸과 다른 파일의 절을 가리키는 꼴
- `question-filter-what-needs-another-person`: 근거 자료가 정하지 않은 전이를 질의로 남기는 기준
- `structure-write-the-project-file-as-the-project-map`: 두 중분류가 들어가는 프로젝트 설계서

참고: [Martin Fowler: Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html).

**Incorrect 1 (화면 설계서의 `State`에 용어 뜻과 상태 전이를 다시 적어 프로젝트 설계서와 달라질 수 있습니다):**

<<< ../examples/structure-keep-glossary-and-lifecycles-in-the-project-file/01-incorrect.markdown [coupon-list.md]

**Correct 1 (용어와 상태 전이는 프로젝트 설계서에 한 번 적고 화면 설계서에서는 가리키기만 합니다):**

<<< ../examples/structure-keep-glossary-and-lifecycles-in-the-project-file/02-correct-1.markdown [project.md]

<<< ../examples/structure-keep-glossary-and-lifecycles-in-the-project-file/02-correct-2.markdown [coupon-list.md]
