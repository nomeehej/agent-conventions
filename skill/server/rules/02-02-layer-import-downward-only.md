---
layer: full
readWhen: 두 층이 같은 타입이나 조건을 함께 쓸 때
checkedBy: Biome(7.1의 `noRestrictedImports`, `noImportCycles`)
---

# 위층에서 아래층으로만 흐르는 가져오기

가져오기는 route, service, query, function, 바탕(스키마, 상수, 타입)의 아래로만 가고 `import type`도 셉니다.
route는 query, 표, ORM, 다른 route를, service는 HTTP, 표, ORM을, query는 HTTP와 service를, function은 DB와 위층을
가져오지 않고, `config`는 `app.ts`, `main.ts`, `script`, 테스트만 가져옵니다.
요청 스키마가 function을, `_type`이 행의 타입을 끌어낼 표 정의의 타입을, 어느 층이든 `Database`, `Transaction` 타입을
가져오는 것은 됩니다.

요청 스키마만 function을 부를 수 있습니다. 요청만 보고 아는 조건이 거기에도 필요하기 때문입니다.
위로 가는 가져오기가 하나 생기면 아래층을 따로 시험하거나 다시 쓸 수 없습니다.

## 가져오기 표

| 가져오는 쪽 | 가져와도 되는 것 | 가져오지 않는 것 |
| --- | --- | --- |
| `*.route.ts`, `http` | service, function, 바탕, `http` | query, 표, ORM, 다른 route 파일, `config` |
| `_service` | 다른 service, query, function, 바탕 | HTTP 프레임워크, `http`, route, 표, ORM, `config` |
| `_query` | 다른 query, `database/_sql`, function, 바탕, 표, ORM | HTTP 프레임워크, `http`, route, service, `config` |
| `database/_sql` | 다른 조각, function, 바탕, 표, ORM | `_query`와 그 위의 모든 층, `config` |
| `_function` | 다른 function, `util`, 바탕 | 위의 모든 층, 표, ORM, 파일과 네트워크, `config` |
| `util` | 다른 `util`, 바탕 | 모든 모듈, 표, ORM, 파일과 네트워크, `config` |
| `*.schema.ts` | function, 바탕, 스키마 라이브러리 | 위의 모든 층, 표, ORM, `config` |
| `_constant`, `_type` | 바탕. 행의 타입을 끌어낼 때만 표 정의의 타입 | 그 밖의 모든 층, ORM, `config` |
| 표 정의 | 다른 표 정의, 바탕, ORM | 그 밖의 모든 층, `config` |
| `main.ts`, `app.ts`, `script`, 테스트 | 모든 층 | 없습니다 |

## 짚어 둘 칸

| 경우 | 기준 |
| --- | --- |
| route가 query를 바로 부름 | 하지 않습니다. route는 늘 service를 거칩니다 |
| service가 function을, query가 바탕을 가져옴 | 됩니다. route와 query 사이만 아니면 층을 건너뛰어도 됩니다 |
| `database/database.ts`의 `Database`, `Transaction` 타입 | 바탕입니다. 어느 층이든 가져옵니다 |
| `database/create-database.ts` | 진입 파일과 테스트만 가져옵니다 |
| `@hono/zod-openapi`의 `z` | `*.schema.ts`만 가져옵니다. service가 바깥의 답을 검사할 때는 스키마 라이브러리를 바로 가져옵니다 |
| 요청 스키마와 service가 같은 조건을 봄 | 조건을 function에 두고 둘이 부릅니다. 그 function은 스키마 파일을 가져오지 않습니다 |
| `util` | function과 같은 층입니다. function을 가져오는 층은 `util`도 가져옵니다 |
| 다른 모듈의 파일 | 같은 표를 따릅니다. route 파일을 가져오는 곳은 `app.ts` 하나입니다 |

## 두 층이 함께 쓰는 타입

query가 돌려주고 function이 받는 모양은 `_type`에 둡니다.
표의 행과 같으면 표 정의에서 끌어냅니다(typescript 1.2).
query 파일에서 타입을 내보내면 function이 query를 가져오게 됩니다.

## 유의 사항

- 파일끼리 서로 가져오는 고리는 같은 층에서도 만들지 않습니다. 둘이 함께 쓰는 것을 셋째 파일로 뺍니다.
- 가져오지 않으려고 같은 함수를 복사하지 않습니다. 그 함수의 층이 틀렸는지 먼저 봅니다.

참고: [Biome 문서: noRestrictedImports](https://biomejs.dev/linter/rules/no-restricted-imports/).

**Incorrect 1 (function이 타입 하나 때문에 query를 가져옵니다):**

```ts
// src/module/order/_query/find-order.ts
export interface FoundOrder {
	id: string;
	owner: string;
	status: "placed" | "paid" | "canceled";
}

export const findOrder = async (database: Database, id: string): Promise<FoundOrder | undefined> => {
	const orders = await database.select().from(orderTable).where(eq(orderTable.id, id));

	return orders.at(0);
};
```

```ts
// src/module/order/_function/can-view-order.ts
import type {FoundOrder} from "@/module/order/_query/find-order";
import type {Actor} from "@/module/session/_type/actor";

export const canViewOrder = (order: FoundOrder, actor: Actor) => actor.role === "admin" || order.owner === actor.id;
```

**Correct 1 (두 층이 쓰는 모양을 `_type`에 두고 표 정의에서 끌어냅니다):**

```ts
// src/module/order/_type/order.ts
import type {orderTable} from "@/database/table/order.table";

export type Order = typeof orderTable.$inferSelect;
```

```ts
// src/module/order/_function/can-view-order.ts
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

export const canViewOrder = (order: Order, actor: Actor) => actor.role === "admin" || order.owner === actor.id;
```

**Incorrect 2 (service가 HTTP의 context를 받아 응답을 만듭니다):**

```ts
// src/module/order/_service/read-order.ts
import type {Context} from "hono";

export const readOrder = async (database: Database, context: Context) => {
	const order = await findOrder(database, context.req.param("id"));

	return order === undefined ? context.json({code: "no_order"}, http_status.not_found) : context.json(order);
};
```

**Correct 2 (service는 값을 받고 결과의 이름을 돌려줍니다):**

```ts
// src/module/order/_service/read-order.ts
import {canViewOrder} from "@/module/order/_function/can-view-order";
import {findOrder} from "@/module/order/_query/find-order";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface ReadOrderParams {
	id: string;
	actor: Actor;
}

export const readOrder = async (database: Database, params: ReadOrderParams) => {
	const order = await findOrder(database, params.id);
	if (order === undefined) return {status: "no_order"} as const;
	if (!canViewOrder(order, params.actor)) return {status: "not_owner"} as const;

	return {status: "found", order} as const;
};
```
