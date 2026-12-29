---
title: Write the Project File as the Project Map
titleKo: 프로젝트 설계서의 프로젝트 색인 구성
impact: HIGH
impactDescription: 화면 설계서마다 되풀이될 라우트, 역할, 용어, 공통 동작, 규약을 한 곳에 두고 규약 본문은 베끼지 않게 합니다
appliesWhen:
  - 프로젝트 설계서 `project.md`를 쓰거나 고칠 때
  - 화면 설계서에 프로젝트 전체의 라우트, 계층, 규약을 적으려 할 때
tags: structure, project, map
---

## Write the Project File as the Project Map

**Impact: HIGH (화면 설계서마다 되풀이될 라우트, 역할, 용어, 공통 동작, 규약을 한 곳에 두고 규약 본문은 베끼지 않게 합니다)**

`project.md`는 모든 화면 설계서의 바탕입니다.
화면 설계서에 되풀이될 내용을 여기에 한 번만 적고 화면 설계서는 `[project.md Roles](project.md#roles)`처럼 가리킵니다.

### 문서 머리

| 항목 | 내용 |
| --- | --- |
| 문서 제목 | `# <프로젝트 이름> 프로젝트 설계서` |
| `문서 정보` | 표 항목, 내용. 프로젝트, 상태, 작성일, 개정일, 근거 자료 |
| `목차` | 화면 설계서와 같은 링크 목록. `structure-order-screen-docs-for-two-readers` |

### 구성

| 대분류 | 중분류와 내용 | 둘 때 |
| --- | --- | --- |
| `Overview` | `화면` 표 화면, 파일, 경로, 상태. 파일은 `[coupon-list.md](coupon-list.md)`처럼 링크. 중분류 `Routes`에 라우트 트리와 공통 틀. 세션, 토큰, 스크롤 같은 앱 전체 약속 | 늘 |
| `Questions` | 프로젝트 전체에 걸친 질의와 질의 없이 정한 결정의 카드. `question-keep-cards-in-the-screen-doc` | 카드가 있을 때 |
| `Domain` | `Roles`, `Glossary`, `Lifecycle`, `Constraints`. `Roles`는 역할이 둘 이상일 때 | 해당 내용이 있을 때 |
| `Shared` | `Navigation`, `Errors`, `Format`, 필요하면 `Copy`, `Reuse`. `structure-define-shared-behavior-once` | 두 화면 이상이 같은 동작을 쓸 때 |
| `Structure` | `Data and API`에 spec 판, 생성 명령, 응답 캡처, 앱이 부르는 endpoint. `Tests`에 테스트 폴더와 층. `Conventions`에 적용 skill과 프로젝트 예외. 필요하면 `Layers`, `Known gaps` | 늘 |
| `Reference` | `Materials`에 근거 자료의 기준 범위 표와 자료가 어긋날 때의 기준. `Revisions` | 늘 |

아래 중분류는 각 규칙이 정합니다.

| 중분류 | 정하는 규칙 |
| --- | --- |
| `Roles` | `structure-tabulate-permissions-by-role` |
| `Glossary`, `Lifecycle` | `structure-keep-glossary-and-lifecycles-in-the-project-file` |
| `Constraints` | `structure-record-constraints-in-the-project-file` |
| `Materials` | `material-build-the-truth-table-first` |
| `Revisions` | `structure-keep-the-body-current-and-log-revisions` |

### 판단 기준

| 적으려는 내용 | 처리 |
| --- | --- |
| 화면 설계서에 적으려는 라우트, 역할, 용어, 제약 | `project.md`에 한 번 적고 화면 설계서는 `관련 정의` 목록에서 가리킴 |
| 두 화면 이상이 쓰는 동작 | `project.md`의 `Shared` |
| 한 화면만 쓰는 동작 | 그 화면 설계서 |
| skill이 정한 규약 | 베끼지 않고 `Conventions`에 skill 이름만 적음 |
| 프로젝트가 skill과 다르게 정한 예외 | `Conventions`의 `적용 skill 및 예외` 표의 `프로젝트 예외` 행 |
| 폴더 계층과 소유 규칙 가운데 프로젝트 예외 | `Structure`의 `Layers` |
| 알고도 둔 결함과 코드의 함정. 화면 설계서에서 가리키는 내용 | `Structure`의 `Known gaps` |

### 유의 사항

- 해당하는 내용이 없는 대분류와 중분류는 두지 않습니다.
- 화면 설계서를 새로 만들면 `Overview`의 `화면` 표에 행을 더합니다.
- 화면 설계서는 `관련 정의` 목록에 `- 권한: [project.md Roles](project.md#roles)` 꼴로 가리키는 줄을 모읍니다.

### 관련 규칙

- `writing-draw-flows-with-mermaid-and-trees-as-text`: 라우트 트리와 테스트 폴더 트리를 그리는 법
- `writing-link-section-names-and-keep-node-ids`: 다른 파일의 절을 가리키는 꼴

참고: [Google 문서 가이드: 중복은 악입니다](https://google.github.io/styleguide/docguide/best_practices.html),
[Write the Docs 원칙: 고유성](https://www.writethedocs.org/guide/writing/docs-principles/#unique).

**Incorrect 1 (skill 규약 본문을 프로젝트 설계서에 베끼면 규약이 두 곳에서 따로 바뀝니다):**

<<< ../examples/structure-write-the-project-file-as-the-project-map/01-incorrect.markdown [project.md]

**Correct 1 (목차가 여섯 대분류를 보여 주고 `Conventions`에는 skill 이름과 프로젝트 예외만 적습니다):**

<<< ../examples/structure-write-the-project-file-as-the-project-map/02-correct-1.markdown [project.md]

<<< ../examples/structure-write-the-project-file-as-the-project-map/02-correct-2.markdown [project.md]
