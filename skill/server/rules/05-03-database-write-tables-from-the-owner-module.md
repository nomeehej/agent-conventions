---
title: Write Tables From the Owner Module
titleKo: 주인 모듈만 고치는 표
impact: HIGH
impactDescription: 표의 값이 틀렸을 때 볼 파일이 폴더 하나로 좁혀집니다
appliesWhen:
  - "`insert`, `update`, `delete`나 잠금이 있는 query를 만들거나 옮길 때"
  - 한 모듈의 동작이 다른 모듈의 표를 바꾸게 될 때
reviewWith: service-open-transactions-only-in-services
tags: database, module
---

## Write Tables From the Owner Module

**Impact: HIGH (표의 값이 틀렸을 때 볼 파일이 폴더 하나로 좁혀집니다)**

표마다 주인 모듈이 하나이고 그 표에 쓰거나 잠그는 query는 주인의 `_query`에만 둡니다.
읽는 query는 어느 모듈의 service든 부르고, 다른 모듈의 표도 조인합니다.
파일은 `from`에 적은 표의 주인에 둡니다.

### 주인의 결정

위에서부터 묻고 처음 걸리는 줄이 주인입니다.

| 차례 | 표 | 주인 |
| --- | --- | --- |
| 1 | 이름이 주소의 첫 마디임. `/sessions`가 있는 `session` | 자기 이름의 모듈 |
| 2 | 이름이 다른 표나 모듈의 이름으로 시작함. `order_line`, `product_image` | 그 표의 주인이나 그 모듈 |
| 3 | 다른 표에 딸림. 가리키는 행을 지우면 함께 지우는 `review` | 딸려 있는 그 표의 주인 |
| 4 | 그 밖. `stock` | 자기 이름의 모듈 |

둘째 줄에서 맞는 이름이 둘 이상이면 더 긴 이름입니다.
셋째 줄에서 딸려 있는 표가 둘 이상이면 주소에서 앞에 나오는 쪽입니다. `/products/{id}/reviews`면 `product`입니다.
주소가 없으면 표 정의에 먼저 적은 외래 키가 가리키는 쪽입니다.
회사나 프로젝트처럼 거의 모든 표가 딸려 있는 표는 셋째 줄에서 세지 않습니다. 세면 모든 표가 그 모듈로 갑니다.

### 다른 모듈의 표를 바꿀 때

| 경우 | 처리 |
| --- | --- |
| 행만 바꾸면 됨 | 주인의 query를 부릅니다 |
| 주인의 업무 규칙이 걸림 | 주인의 service를 부릅니다. 첫 인자로 `transaction`을 넘깁니다. 그 service가 메일처럼 바깥을 부르면 `service-finish-one-action-in-one-service`를 봅니다 |
| 필요한 query가 없음 | 주인의 `_query`에 새로 만듭니다 |

테스트의 준비 데이터와 migration은 이 규칙의 대상이 아닙니다.

**Incorrect 1 (주문 모듈의 query가 재고 표를 고칩니다):**

<<< ../examples/database-write-tables-from-the-owner-module/01-incorrect.ts

**Correct 1 (재고는 재고 모듈의 query가 고치고 service가 둘을 이어 부릅니다):**

<<< ../examples/database-write-tables-from-the-owner-module/02-correct-1.ts

<<< ../examples/database-write-tables-from-the-owner-module/02-correct-2.ts
