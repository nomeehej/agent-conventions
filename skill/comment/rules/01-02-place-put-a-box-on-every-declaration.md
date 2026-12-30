---
title: Put a Box on Every Declaration
titleKo: 선언 위의 상자
impact: HIGH
impactDescription: 본문을 열지 않고도 선언이 하는 일을 한국어로 확인합니다
appliesWhen:
  - 함수, 컴포넌트, 훅, service, 쿼리를 추가하거나 이름이나 하는 일을 바꿀 때
  - 타입, 프롭스, 스키마를 추가하거나 이름이나 필드를 바꿀 때
  - 제외: 내보내지 않는 한 줄 함수인 경우
requiresSelected: shape-lay-out-a-box-as-title-rows-and-tags, tag-write-facts-on-tag-lines
tags: comments, boxes, types
---

## Put a Box on Every Declaration

**Impact: HIGH (본문을 열지 않고도 선언이 하는 일을 한국어로 확인합니다)**

내보낸 함수, 컴포넌트, 훅, 타입의 바로 위에는 상자를 둡니다.
영어 이름만으로는 한국어로 읽는 사람이 하는 일을 바로 알 수 없기 때문입니다.

### 구성

| 선언 | 제목 | 내용 |
| --- | --- | --- |
| 함수, 컴포넌트, 훅, service, 쿼리 | 선언의 이름을 옮긴 명사 | 하는 일을 `@desc` 한 줄로 적습니다 |
| 타입, 프롭스, 스키마 | 무엇의 타입인지를 적은 명사 | 필드마다 한 줄을 적습니다 |

### 판단 기준

| 선언 | 상자 |
| --- | --- |
| 내보낸 함수, 컴포넌트, 훅, 타입, 스키마 | 둡니다 |
| 내보내지 않는 여러 줄 함수 | 둡니다 |
| 오버로드 | 첫 번째 시그니처 위에 하나를 둡니다 |
| 내보내지 않는 한 줄 함수 | 두지 않습니다 |
| 내보내지 않는 타입 | 이름으로 알 수 없는 필드가 있는 경우에 둡니다 |
| 함수 안에서 선언한 함수 | 두지 않습니다. 컴포넌트와 훅의 핸들러는 묶음의 상자에 적습니다 |

### 유의 사항

- 필드의 이름을 옮긴 말밖에 적을 내용이 없으면 그 필드의 줄은 적지 않습니다.
- API 문서로 나가는 스키마처럼 필드마다 `description`이 있으면 상자에 필드의 줄을 적지 않습니다.
  같은 설명을 두 곳에 적으면 한쪽만 고치게 되기 때문입니다.
- 적을 필드가 하나도 없는 타입은 `@desc`에 쓰는 곳을 적습니다.
- 서버의 service와 쿼리는 잠금의 차례, 트랜잭션, 커밋 후의 호출을 `@caution`으로 적습니다.
  긴 service는 그 코드가 있는 구획의 상자에 적습니다. `place-put-one-box-on-each-service-section`이 정합니다.
- 선언이 하는 일을 바꾸면 상자도 같은 변경에서 고칩니다.

**Incorrect 1 (내보낸 함수에 상자가 없어 이름과 본문을 함께 읽어야 합니다):**

<<< ../examples/place-put-a-box-on-every-declaration/01-incorrect.ts

**Correct 1 (제목과 `@desc`로 하는 일을 적습니다):**

<<< ../examples/place-put-a-box-on-every-declaration/02-correct.ts

**Incorrect 2 (값이 없는 경우와 호출 뒤의 동작을 알 수 없습니다):**

<<< ../examples/place-put-a-box-on-every-declaration/03-incorrect.ts

**Correct 2 (프롭스마다 한 줄을 적습니다):**

<<< ../examples/place-put-a-box-on-every-declaration/04-correct.ts

**Correct (service의 상자에 잠금의 이유를 `@caution`으로 적습니다):**

<<< ../examples/place-put-a-box-on-every-declaration/05-correct.ts

**Correct (훅은 함수와 같은 상자를 씁니다):**

<<< ../examples/place-put-a-box-on-every-declaration/06-correct.ts

**Correct (내보내지 않는 한 줄 함수에는 상자를 두지 않습니다):**

<<< ../examples/place-put-a-box-on-every-declaration/07-correct.ts
