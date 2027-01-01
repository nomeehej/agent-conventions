---
layer: full
readWhen: 정해진 값만 담는 열, 여러 행의 합, 고치다 겹치는 값을 다룰 때
---

# DB의 제약으로 지키는 늘 참인 조건

늘 참인 조건은 코드의 검사 대신 `unique`, `notNull`, `references`, `check`로 지키고, 두 번 올 수 있는 요청은 부르는 쪽이
정한 ID를 `unique` 열에 저장합니다.
있어서 못 넣는 것이 정상이면 `onConflictDoNothing({target})`으로 넣어 돌아온 행이 없을 때 service가 거절하고, 제약의
오류를 `catch`로 읽지 않습니다.
요청에서 온 ID의 행이 없는 것은 먼저 읽어 거절합니다.

읽고 나서 넣는 사이에 다른 요청이 같은 것을 넣을 수 있기 때문입니다.

## 조건과 제약

| 늘 참인 조건 | 제약 |
| --- | --- |
| 둘이 있으면 안 됨 | 기본 키나 `unique`. 조건이 붙으면 부분 `unique` 인덱스 |
| 값이 비면 안 됨 | `notNull` |
| 가리키는 행이 있어야 함 | `references`. 다른 표의 ID를 담는 열에는 모두 적습니다 |
| 값이 범위를 넘으면 안 됨 | `check` |
| 정해진 값만 됨 | `text`의 `enum`과 `check`. `enum`은 코드의 타입만 좁힙니다 |
| 같은 요청이 두 번 와도 하나만 저장함(다시 누르기, 재시도) | 부르는 쪽이 정한 요청의 ID를 `unique` 열에 저장함 |

여러 행을 더해야 아는 조건은 제약으로 적지 못합니다.
그때는 그 행들이 가리키는 행을 잠근 뒤 더하고, 판단하고, 넣습니다(4.3).

## 제약에 걸린 결과

| 경우 | 처리 |
| --- | --- |
| 이미 있어서 넣지 못함이 정상인 결과 | 어느 제약인지 `target`에 적은 `onConflictDoNothing`으로 넣고, 돌아온 행이 없으면 service가 거절로 바꿉니다 |
| 고치다가 중복될 수 있음(이메일 바꾸기) | 먼저 읽어서 거절을 돌려줍니다. 그 사이에 생긴 중복은 제약이 막고 500이 됩니다 |
| 요청에서 온 ID가 가리키는 행이 없음 | 먼저 읽어서 거절을 돌려줍니다. `references`는 그 사이에 지워진 경우를 막습니다 |
| 넘으면 안 되는 값을 빼기 | `where`에 같은 조건을 적고, 바뀐 행이 없으면 service가 거절로 바꿉니다 |
| 코드가 맞으면 걸리지 않음 | 잡지 않습니다. 던진 오류가 500이 되고 기록됩니다 |

제약 이름이나 오류 코드를 읽어 거절로 바꾸는 `catch`는 쓰지 않습니다.
트랜잭션 안에서 오류가 나면 저장점으로 되돌리기 전에는 다음 문장이 실행되지 않습니다.

참고: [PostgreSQL 문서: `ON CONFLICT`와 `RETURNING`](https://www.postgresql.org/docs/current/sql-insert.html),
[Drizzle 문서: 인덱스와 제약](https://orm.drizzle.team/docs/indexes-constraints).

**Incorrect 1 (신청이 있는지 본 뒤에 넣어서 동시에 온 두 요청이 모두 통과합니다):**

```ts
// src/module/stock/_service/request-restock-alert.ts
export const requestRestockAlert = async (database: Database, params: RequestRestockAlertParams) => {
	const stock = await findStock(database, params.productId);
	if (stock === undefined) return {status: "no_product"} as const;

	const isRequested = await hasRestockAlert(database, {productId: params.productId, userId: params.actor.id});
	if (isRequested) return {status: "already_requested"} as const;

	await saveRestockAlert(database, {productId: params.productId, userId: params.actor.id, requestedAt: params.now});

	return {status: "requested"} as const;
};
```

**Correct 1 (기본 키가 중복을 막고 넣지 못한 결과를 거절로 바꿉니다):**

```ts
// src/module/stock/_service/request-restock-alert.ts
import {findStock} from "@/module/stock/_query/find-stock";
import {saveRestockAlert} from "@/module/stock/_query/save-restock-alert";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface RequestRestockAlertParams {
	productId: string;
	actor: Actor;
	now: Date;
}

export const requestRestockAlert = async (database: Database, params: RequestRestockAlertParams) => {
	const stock = await findStock(database, params.productId);
	if (stock === undefined) return {status: "no_product"} as const;

	const alert = await saveRestockAlert(database, {productId: params.productId, userId: params.actor.id, requestedAt: params.now});
	if (alert === undefined) return {status: "already_requested"} as const;

	return {status: "requested"} as const;
};
```

```ts
// src/module/stock/_query/save-restock-alert.ts
import {restockAlertTable} from "@/database/table/restock-alert.table";

import type {Database} from "@/database/database";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재입고 알림 신청 저장
//
// @desc  재입고 알림의 신청을 저장하여 반환하며, 이미 신청한 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const saveRestockAlert = async (database: Database, alert: typeof restockAlertTable.$inferInsert) => {
	const alerts = await database
		.insert(restockAlertTable)
		.values(alert)
		.onConflictDoNothing({target: [restockAlertTable.productId, restockAlertTable.userId]})
		.returning();

	return alerts.at(0);
};
```

```ts
// src/database/table/restock-alert.table.ts
import {pgTable, primaryKey, text, timestamp} from "drizzle-orm/pg-core";

import {stockTable} from "@/database/table/stock.table";
import {userTable} from "@/database/table/user.table";

export const restockAlertTable = pgTable(
	"restock_alert",
	{
		productId: text("product_id")
			.notNull()
			.references(() => stockTable.productId),
		userId: text("user_id")
			.notNull()
			.references(() => userTable.id),
		requestedAt: timestamp("requested_at", {withTimezone: true}).notNull(),
	},
	(table) => [primaryKey({columns: [table.productId, table.userId]})],
);
```

**Correct (음수가 되면 안 되는 개수와 가리키는 행을 표 정의에 적습니다):**

```ts
// src/database/table/stock.table.ts
import {sql} from "drizzle-orm";
import {check, integer, pgTable, text} from "drizzle-orm/pg-core";

export const stockTable = pgTable(
	"stock",
	{
		productId: text("product_id").primaryKey(),
		price: integer("price").notNull(),
		count: integer("count").notNull(),
	},
	(table) => [check("stock_price_not_negative", sql`${table.price} >= 0`), check("stock_count_not_negative", sql`${table.count} >= 0`)],
);
```

```ts
// src/database/table/order.table.ts
import {sql} from "drizzle-orm";
import {check, integer, pgTable, text, timestamp} from "drizzle-orm/pg-core";

import {stockTable} from "@/database/table/stock.table";
import {userTable} from "@/database/table/user.table";

export const orderTable = pgTable(
	"order",
	{
		id: text("id").primaryKey(),
		owner: text("owner")
			.notNull()
			.references(() => userTable.id),
		productId: text("product_id")
			.notNull()
			.references(() => stockTable.productId),
		quantity: integer("quantity").notNull(),
		total: integer("total").notNull(),
		status: text("status", {enum: ["placed", "paid", "canceled"]}).notNull(),
		placedAt: timestamp("placed_at", {withTimezone: true}).notNull(),
		canceledAt: timestamp("canceled_at", {withTimezone: true}),
		receiptKey: text("receipt_key"),
	},
	(table) => [
		check("order_quantity_positive", sql`${table.quantity} > 0`),
		check("order_total_not_negative", sql`${table.total} >= 0`),
		check("order_status_known", sql`${table.status} in ('placed', 'paid', 'canceled')`),
	],
);
```
