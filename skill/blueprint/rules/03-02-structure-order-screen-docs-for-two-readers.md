---
title: Order Screen Docs for Two Readers
titleKo: 독자 기준 화면 설계서의 대분류 순서
impact: HIGH
impactDescription: 사람은 위쪽 대분류와 구역 절만 읽고 결론을 알게 하고 구현하는 쪽은 Structure와 Check까지 읽어 코드 없이 구현하게 합니다
appliesWhen:
  - 화면 설계서를 쓰거나 절을 옮길 때
  - 화면 설계서에 새 중분류를 더할 때
tags: structure, screen, sections, order
---

## Order Screen Docs for Two Readers

**Impact: HIGH (사람은 위쪽 대분류와 구역 절만 읽고 결론을 알게 하고 구현하는 쪽은 Structure와 Check까지 읽어 코드 없이 구현하게 합니다)**

화면 설계서는 문서 머리 뒤에 여덟 대분류를 정해진 순서로 둡니다.
`Overview`에서 `Questions`까지는 결론과 할 일, `Screen`은 사람이 화면에서 확인하는 내용입니다.
`Structure`에서 `Reference`까지는 구현과 근거입니다.
사람은 위쪽만 읽고 결론을 알고, 구현하는 쪽은 끝까지 읽어 코드 없이 구현하기 때문입니다.

### 문서 머리

| 항목 | 내용 |
| --- | --- |
| 문서 제목 | `# <화면 이름> 화면 설계서` |
| `문서 정보` | 표 항목, 내용. 화면, 경로, 상태, 작성일, 개정일, 근거 자료 |
| `목차` | 대분류와 중분류마다 한 줄인 링크 목록. `- [Screen](#screen): 기재 내용`. 중분류는 두 칸 들여 씀 |

문서를 읽는 법이나 표기 약속은 문서 머리에 적지 않습니다.

### 대분류

| 대분류 | 내용 | 정하는 규칙 |
| --- | --- | --- |
| `Overview` | `주요 기능` 목록, `화면 구성` 표 번호, 구역, 내용 | 이 규칙 |
| `Scope` | `범위 및 완료 기준` 표. 조건 없이 늘 씀 | `structure-state-scope-non-goals-and-done-criteria` |
| `Plan` | `구현 단계`, `단계별 검사 명령` 표. 중분류 `Follow-up`, `Expected from BE` | `stage-split-work-into-gated-stages` |
| `Questions` | 질의 카드마다 중분류. 미결 질의가 먼저 | `question-keep-cards-in-the-screen-doc` |
| `Screen` | 구역마다 중분류. 그 뒤에 아래 화면 중분류 | 아래 중분류 표 |
| `Structure` | `Reuse`, `Data and API`, `Errors`, `State`, `Rules`, `Chart mappers`, `Tree` | 아래 중분류 표 |
| `Check` | `Scenarios` | `stage-derive-checks-from-state-tables` |
| `Reference` | `Sources`, `Revisions` | `material-compare-sources-item-by-item`, `structure-keep-the-body-current-and-log-revisions` |

### 중분류

| 중분류 | 둘 때 | 내용 |
| --- | --- | --- |
| `Follow-up` | 구현 뒤에 확인할 항목이 있을 때 | `구현 후 확인 사항` 표 |
| `Expected from BE` | spec에 없어 FE가 형식을 제안할 때 | 제안 표와 Fallback |
| 구역 | 구역마다 | 아래 구역 중분류 순서 |
| `Loading, empty and errors` | 대기, 빈 값, 실패 화면이 있을 때 | 구역마다 상태와 화면, 검사. 코드별 반응은 `[Errors](#errors)`를 가리킴 |
| `Permissions` | 역할 둘 이상이 화면을 다르게 볼 때 | `structure-tabulate-permissions-by-role` |
| `Validation` | 화면에 입력이 있을 때 | `structure-define-validation-per-field` |
| `Responsive` | 폭에 따라 구역이 바뀔 때 | `structure-record-responsive-behavior-by-width` |
| `Copy` | 화면 문구가 있을 때 | 표 구역, 위치, 문구. 오류, 검증, 권한 문구는 각 표에만 적음 |
| `Reuse` | 기존 부품을 쓸 때 | 표 필요 항목, 사용 부품, 사용 위치 |
| `Data and API` | 호출이 있을 때 | 호출 endpoint, 응답 필드, mock 응답, mock 사례 |
| `Errors` | `project.md`와 다르게 반응하는 코드가 있을 때 | `structure-map-error-codes-to-reactions-and-copy` |
| `State` | 주소에 두는 상태 키가 있을 때 | 표 키, 기본값, 변경 동작 |
| `Rules` | 여러 구역이 쓰는 표기와 계산이 있을 때 | 표 규칙, 내용, 코드 |
| `Chart mappers` | 화면에 차트가 있을 때 | 표 입력, 출력, 기대 결과. 응답을 차트 값으로 바꾸는 함수마다 한 행 |
| `Tree` | 늘 | 화면 폴더의 파일 구성. 파일 이름은 여기에만 적음 |

### 판단 기준

| 중분류의 내용 | 대분류 |
| --- | --- |
| 사람이 화면에서 보고 승인하는 결과. 구역, 폭별 모양, 역할별 화면, 입력 검증, 화면 문구 | `Screen` |
| 코드, endpoint, 응답에서 옮긴 대응표. 부품, 조회, 서버 응답 반응, 상태 키, 계산 | `Structure` |

### 구역 중분류 순서

없는 항목은 건너뛰고 순서는 바꾸지 않습니다.

| 순서 | 항목 |
| --- | --- |
| 1 | 설명 문단. 표에 없는 결론이 있을 때만. `writing-write-only-what-tables-cannot-show` |
| 2 | 구역 그림. `writing-show-regions-as-marked-figma-figures` |
| 3 | `<구역> 구성 요소` 표 번호, 구성 요소, 규칙, Figma. 번호는 그림의 표시 번호 |
| 4 | `<구역> 호출 API` 표 API, 훅, 용도 |
| 5 | `<구역> 내부 구조` 트리. `Tree`에 없는 구역 안쪽 구조만 |
| 6 | `<구역> 규칙` 표. 구성 요소 표에 들지 않는 그 구역만의 규칙 |
| 7 | `<동작> 흐름`. `writing-draw-flows-with-mermaid-and-trees-as-text` |

### 유의 사항

- 해당 내용이 없는 중분류는 두지 않습니다.
- 빈 표나 빈 절을 만들지 않습니다.
- 중분류를 더할 때는 위 판단 기준으로 대분류를 먼저 정합니다.
- 대분류 밖에 내용을 두지 않습니다.
- 대분류와 중분류의 이름은 파일 안에서 겹치지 않습니다. 링크가 이름으로 절을 찾기 때문입니다.
- `목차`의 순서와 이름은 본문의 제목과 같습니다.

### 관련 규칙

- `structure-define-shared-behavior-once`: 두 화면 이상이 쓰는 규칙과 문구를 가리키는 법
- `writing-divide-sections-with-headings-and-name-lines`: 제목의 단계, 이름 줄, 빈 줄

참고: [Nielsen Norman Group: 역피라미드 글쓰기](https://www.nngroup.com/articles/inverted-pyramid/),
[Write the Docs 원칙: 훑어보기](https://www.writethedocs.org/guide/writing/docs-principles/#skimmable).

**Incorrect 1 (표기 약속을 풀이하고 구현 내용을 앞에 두어 사람이 결론을 찾으려면 끝까지 읽어야 합니다):**

<<< ../examples/structure-order-screen-docs-for-two-readers/01-incorrect.markdown [coupon-list.md]

**Correct 1 (문서 머리의 목차에 여덟 대분류와 중분류를 정해진 순서로 적습니다):**

<<< ../examples/structure-order-screen-docs-for-two-readers/02-correct-1.markdown [coupon-list.md]

<<< ../examples/structure-order-screen-docs-for-two-readers/02-correct-2.markdown [coupon-list.md]
