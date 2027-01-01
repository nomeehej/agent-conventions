---
layer: brief
checkedBy: Biome(`_sql`의 `await`)
---

# `database/_sql`에 모으는 SQL 조각

query 둘 이상이 쓰는 조건, 식, 서브쿼리는 한 모듈 안이어도 `database/_sql/build-<뜻>.ts`의 `build…` 함수에 두고, 한
query만 쓰면 그 안에 적습니다.
조각은 실행하지 않고 서브쿼리를 만들 때만 `database`를 받으며, 모양이 같아도 뜻이 다르면 따로 둡니다.

조건을 옮겨 적으면 한쪽만 고친 날부터 두 화면의 숫자가 다릅니다.

## 판단 기준

| 조각 | 자리 |
| --- | --- |
| 한 query만 씀 | 그 query 안에 적습니다 |
| query 둘 이상이 씀. 한 모듈 안이어도 같음 | `database/_sql/build-<뜻>.ts` |
| 실행해서 결과를 돌려줌 | 조각이 아닙니다. 주인 모듈의 `_query`에 둡니다 |
| SQL이 아닌 값을 계산함 | function입니다 |
| 모양만 같고 뜻이 다름 | 따로 둡니다. 한쪽이 바뀔 때 함께 바뀌면 안 됩니다 |

## 유의 사항

- 이름은 SQL의 모양이 아니라 뜻으로 짓습니다. `buildPaidAndPositive`가 아니라 `buildSaleCondition`입니다.
- 조각은 `await`를 쓰지 않고 `database`를 받지 않습니다. 서브쿼리를 만들 때만 `database`를 받습니다.
- 모듈의 `_query`와 이름을 나누는 까닭은 1.2에 있습니다.

**Incorrect 1 (매출의 조건을 두 query가 따로 적어서 한쪽은 0원 주문을 셉니다):**

```ts
// src/module/order/_query/count-sales.ts
export const countSales = (database: Database, params: {since: Date}) =>
	database.$count(orderTable, and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, params.since)));
```

```ts
// src/module/order/_query/load-product-sales.ts
export const loadProductSales = (database: Database, params: {since: Date}) =>
	database
		.select({productId: orderTable.productId, count: count(), total: sum(orderTable.total)})
		.from(orderTable)
		.where(and(eq(orderTable.status, "paid"), gte(orderTable.placedAt, params.since)))
		.groupBy(orderTable.productId);
```

**Correct 1 (매출의 뜻을 조각 하나에 두고 query가 가져다 씁니다):**

```ts
// src/database/_sql/build-sale-condition.ts
import {and, eq, gt, gte} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 매출 조건 생성
//
// @desc        기준 시각 이후에 접수된 주문 중 결제된 주문을 찾는 조건을 반환합니다.
// @constraint  0원인 주문은 견본이므로, 매출에 포함하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildSaleCondition = (since: Date) => and(eq(orderTable.status, "paid"), gt(orderTable.total, 0), gte(orderTable.placedAt, since));
```

```ts
// src/module/order/_query/load-product-sales.ts
import {count, sum} from "drizzle-orm";

import {buildSaleCondition} from "@/database/_sql/build-sale-condition";
import {orderTable} from "@/database/table/order.table";

import type {Database} from "@/database/database";

interface LoadProductSalesParams {
	since: Date;
}

export const loadProductSales = (database: Database, params: LoadProductSalesParams) =>
	database
		.select({productId: orderTable.productId, count: count(), total: sum(orderTable.total)})
		.from(orderTable)
		.where(buildSaleCondition(params.since))
		.groupBy(orderTable.productId);
```
