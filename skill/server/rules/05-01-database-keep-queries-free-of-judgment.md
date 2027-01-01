---
layer: full
readWhen: 정렬할 열을 요청에서 받거나, 늘 함께 넣는 행이나 계산을 query에 둘 때
checkedBy: Biome(`_query`의 `.transaction(`과 `return {status}`, `sql.raw`)
---

# 판단 없이 행만 다루는 query

query는 SQL을 실행해 행(`find`는 하나나 `undefined`, `load`는 배열), 개수, 있는지만 돌려주고, 트랜잭션을 열거나, 읽은
값으로 갈려 다른 문장을 실행하거나, 거절 `{status}`를 만들지 않습니다.
`where` 하나로 적을 수 있는 조건(`count + change >= 0`)은 적고, 고치거나 지우는 문장에는 선택 조건을 두지 않습니다.
보이는 범위는 `owner: string | undefined`처럼 부르는 쪽이 꼭 적게 받고, 요청의 값은 매개변수로 넣으며 `sql.raw`는 쓰지
않습니다.

되는지 안 되는지는 정하지 않습니다.
판단이 든 query는 그 판단이 필요 없는 동작에서 쓸 수 없습니다.

## 돌려주는 값

| query | 돌려주는 값 |
| --- | --- |
| `find` | 행 하나 또는 `undefined` |
| `load` | 행의 배열. 없으면 빈 배열 |
| `lock` | 하나를 잠그면 `find`처럼, 여럿을 잠그면 `load`처럼 |
| `has`, `count`, `sum` | 참과 거짓, 개수, 합계 |
| `save`, `remove` | 없음. 바뀐 행이 필요하면 `returning()`의 행 |

`{status: "…"}`는 돌려주지 않습니다.
행이 없다는 뜻의 `undefined`를 거절로 바꾸는 것은 service입니다.

## 조건과 문장

| 경우 | 처리 |
| --- | --- |
| 고칠 문장의 `where` 하나로 적을 수 있는 조건(`count + change >= 0`) | `where`에 적습니다. 바뀐 행이 없으면 `undefined`를 돌려줍니다 |
| 읽은 값으로 갈려서 다른 문장을 실행함 | service로 옮깁니다 |
| 늘 함께 넣는 행(주문과 그 줄) | 한 query에 두고 `Transaction`을 받습니다. 줄만 넣는 동작이 따로 있으면 줄의 query를 나누고 service가 둘을 부릅니다 |
| 더하고 세고 묶는 계산 | 행을 모두 읽어 와야 하면 SQL에서 합니다. 이미 읽은 행이면 function에서 합니다 |
| 읽는 query의 선택 조건 | 됩니다. `undefined`인 조건은 빠집니다 |
| 볼 수 있는 범위를 좁히는 조건 | 선택으로 받지 않습니다. `owner: string \| undefined`로 받아 부르는 쪽이 꼭 적게 합니다 |
| 고치거나 지우는 문장의 선택 조건 | 쓰지 않습니다. 값이 비면 `where`가 사라져서 표 전체가 바뀝니다 |

## 요청에서 온 값

| 넣을 값 | 방법 |
| --- | --- |
| 비교하거나 저장할 값 | `eq(…)`이나 `sql` 템플릿의 `${…}`에 넣습니다. 매개변수로 전달됩니다 |
| 정렬할 열, 방향 | 정해진 이름만 받고 분기로 열을 선택합니다 |
| `sql.raw` | 쓰지 않습니다. 글자를 그대로 SQL에 끼웁니다 |

참고: [Drizzle 문서: `sql` 템플릿과 `sql.raw`](https://orm.drizzle.team/docs/sql).

**Incorrect 1 (query가 트랜잭션을 열고 거절의 까닭을 돌려줍니다):**

```ts
// src/module/order/_query/cancel-order.ts
export const cancelOrder = (database: Database, params: {id: string; canceledAt: Date}) =>
	database.transaction(async (transaction) => {
		const orders = await transaction.select().from(orderTable).where(eq(orderTable.id, params.id)).for("no key update");
		if (orders.at(0)?.status === "canceled") return {status: "already_canceled"} as const;

		await transaction.update(orderTable).set({status: "canceled", canceledAt: params.canceledAt}).where(eq(orderTable.id, params.id));

		return {status: "canceled"} as const;
	});
```

**Correct 1 (행의 상태만 바꾸고 판단은 부르는 쪽에 둡니다):**

```ts
// src/module/order/_query/save-order-cancellation.ts
import {eq} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface OrderCancellation {
	id: string;
	canceledAt: Date;
}

export const saveOrderCancellation = async (database: Database, cancellation: OrderCancellation) => {
	await database.update(orderTable).set({status: "canceled", canceledAt: cancellation.canceledAt}).where(eq(orderTable.id, cancellation.id));
};
```

**Incorrect 2 (`productId`가 비면 모든 신청이 지워집니다):**

```ts
// src/module/stock/_query/remove-restock-alerts.ts
export const removeRestockAlerts = async (database: Database, params: {productId?: string}) => {
	const condition = params.productId === undefined ? undefined : eq(restockAlertTable.productId, params.productId);

	await database.delete(restockAlertTable).where(condition);
};
```

**Correct 2 (지울 대상을 반드시 받습니다):**

```ts
// src/module/stock/_query/remove-restock-alerts.ts
import {eq} from "drizzle-orm";

import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

export const removeRestockAlerts = async (database: Database, productId: string) => {
	await database.delete(restockAlertTable).where(eq(restockAlertTable.productId, productId));
};
```

**Incorrect 3 (요청에서 온 글자를 SQL에 그대로 끼웁니다):**

```ts
// src/module/stock/_query/load-stocks.ts
export const loadStocks = (database: Database, params: {sort: string}) =>
	database.select().from(stockTable).orderBy(sql.raw(params.sort));
```

**Correct 3 (정해진 이름만 받고 열은 코드가 선택합니다):**

```ts
// src/module/stock/_query/load-stocks.ts
import {asc} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Database} from "@/database/database";

interface LoadStocksParams {
	sort: "count" | "price";
}

export const loadStocks = (database: Database, params: LoadStocksParams) =>
	database.select().from(stockTable).orderBy(asc(params.sort === "count" ? stockTable.count : stockTable.price));
```
