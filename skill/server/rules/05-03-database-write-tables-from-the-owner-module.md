---
layer: full
readWhen: 표의 주인이 둘로 보일 때
---

# 주인 모듈만 고치는 표

표마다 주인 모듈이 하나이고 쓰거나 잠그는 query는 주인의, 읽는 query는 `from` 표 주인의 `_query`에 둡니다.
주인은 주소의 첫 마디와 이름이 같은 모듈, 이름이 다른 표나 모듈로 시작하면 그쪽, 함께 지워지는 딸린 표면 가리키는
표(회사처럼 거의 모든 표가 딸린 표는 제외)의 주인, 그 밖은 자기 이름의 모듈입니다.
다른 모듈의 표는 그 query로, 업무 규칙이 걸리면 그 service에 `transaction`을 넘겨 바꿉니다.

읽는 query는 어느 모듈의 service든 부르고, 다른 모듈의 표도 조인합니다.

## 주인의 결정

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

## 다른 모듈의 표를 바꿀 때

| 경우 | 처리 |
| --- | --- |
| 행만 바꾸면 됨 | 주인의 query를 부릅니다 |
| 주인의 업무 규칙이 걸림 | 주인의 service를 부릅니다. 첫 인자로 `transaction`을 넘깁니다. 그 service가 메일처럼 바깥을 부르면 4.1을 봅니다 |
| 필요한 query가 없음 | 주인의 `_query`에 새로 만듭니다 |

테스트의 준비 데이터와 migration은 이 규칙의 대상이 아닙니다.

**Incorrect 1 (주문 모듈의 query가 재고 표를 고칩니다):**

```ts
// src/module/order/_query/save-order.ts
export const saveOrder = async (database: Database, order: Order) => {
	await database.insert(orderTable).values(order);
	await database.update(stockTable).set({count: sql`${stockTable.count} - ${order.quantity}`}).where(eq(stockTable.productId, order.productId));
};
```

**Correct 1 (재고는 재고 모듈의 query가 고치고 service가 둘을 이어 부릅니다):**

```ts
// src/module/order/_query/save-order.ts
import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";
import type {Order} from "@/module/order/_type/order";

export const saveOrder = async (database: Database, order: Order) => {
	await database.insert(orderTable).values(order);
};
```

```ts
// src/module/stock/_query/save-stock-change.ts
import {and, eq, sql} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface StockChange {
	productId: string;
	change: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재고 변동 저장
//
// @desc  재고의 수량을 변동량만큼 변경하여 반환하며, 수량이 0보다 작아지는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const saveStockChange = async (database: Database, params: StockChange) => {
	const count = sql<number>`${stockTable.count} + ${params.change}`;
	const stocks = await database
		.update(stockTable)
		.set({count})
		.where(and(eq(stockTable.productId, params.productId), sql`${count} >= 0`))
		.returning();

	return stocks.at(0);
};
```
