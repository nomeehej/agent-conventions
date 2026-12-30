---
title: Put One Box on Each Service Section
titleKo: 긴 service의 구획마다 두는 상자 하나
impact: HIGH
impactDescription: 제약과 주의 사항을 그 코드가 있는 구획에서 읽습니다
appliesWhen:
  - 트랜잭션이 있고 본문이 30줄 이상인 service를 추가하거나 본문을 바꿀 때
  - service 본문의 상자를 추가하거나 옮길 때
requiresSelected: place-write-comments-only-in-boxes, shape-write-one-name-on-one-row
reviewWith: tag-write-facts-on-tag-lines
tags: comments, boxes, services
---

## Put One Box on Each Service Section

**Impact: HIGH (제약과 주의 사항을 그 코드가 있는 구획에서 읽습니다)**

내보낸 service에 트랜잭션이 있고 본문이 30줄 이상이면 본문의 구획마다 상자를 하나씩, 넷까지 둡니다.
함수의 상자에 모든 사실을 모으면 어느 줄에 해당하는 사실인지 본문에서 다시 찾아야 하기 때문입니다.
상자는 구획의 첫 문장 바로 위에 두고, 그 구획에서 선언한 이름만 적습니다.

### 구성

| 구획 | 제목의 예 | 구획에 있는 코드 |
| --- | --- | --- |
| 조회 | 선물 주문의 조회 | 트랜잭션 밖의 읽기와 그 값으로 정하는 거절 |
| 저장 | 선물 주문의 저장 | 저장할 값의 준비, 트랜잭션, 트랜잭션이 반환한 거절 |
| 후속 | 선물 주문의 후속 | 커밋한 뒤의 메일, 알림, 발행 |
| 결과 | 선물 주문의 결과 | 응답에만 쓰는 읽기와 `return` |

없는 구획은 건너뛰고, 있는 구획은 이 차례를 지킵니다.

### 판단 기준

| 조건 | 처리 |
| --- | --- |
| 트랜잭션이 없거나 본문이 30줄보다 짧은 service인 경우 | 본문에 상자를 두지 않습니다. 사실은 함수의 상자에 적습니다 |
| 구획의 이름과 코드가 모두 스스로 설명되는 경우 | 그 구획의 상자를 두지 않습니다 |
| 구획이 하나뿐인 경우 | 본문에 상자를 두지 않습니다. 함수의 상자와 내용이 겹칩니다 |
| 구획 하나에 상자가 둘 이상 필요하거나 차례가 섞이는 경우 | service를 동작마다 나눕니다 |

- 줄 수를 셀 때 본문의 주석은 제외합니다.
- `@constraint`, `@caution`, `@exception`, `@temporary`는 그 코드가 있는 구획의 상자에 적습니다.
  함수의 상자에 같은 사실을 남기지 않습니다.
- 함수의 상자에는 `@desc`, `@ref`, 함수 전체에 해당하는 사실만 적습니다.
- 트랜잭션의 콜백 안에는 상자를 두지 않습니다. 콜백 안의 사실은 저장의 상자에 적습니다.

**Incorrect 1 (제약과 주의 사항이 함수의 상자에 모여 있어서 어느 줄의 사실인지 알 수 없습니다):**

<<< ../examples/place-put-one-box-on-each-service-section/01-incorrect.ts

**Correct 1 (사실마다 그 코드가 있는 구획의 상자에 적습니다):**

<<< ../examples/place-put-one-box-on-each-service-section/02-correct.ts
