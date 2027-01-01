---
layer: full
readWhen: 행을 둘 이상 잠그거나 고칠 때, 쓰기나 부른 service의 결과로 거절을 알 때, 잠글 행이 없을 때
checkedBy: Biome(트랜잭션 콜백 안에서 바깥 `database`의 속성과 메서드를 쓰거나 첫 인자로 넘긴 곳)
---

# service만 여는 트랜잭션과 잠금의 순서

트랜잭션은 service만 열며, 쓰는 문장이 둘 이상이거나 읽은 값으로 판단해 쓰면 열어 `lock…` query로 잠그고, 판단하고,
씁니다(있는지, 누구의 것인지만 보면 잠그지 않습니다).
거절을 돌려주면 커밋되므로 모든 거절을 첫 쓰기보다 앞에 두고(쓰기 하나의 결과로 아는 거절은 그 쓰기를 맨 앞에), 콜백
안에서는 받은 `transaction`만 씁니다.
잠금은 `for("no key update")`(지울 때만 `for("update")`)이고, 여러 행은 모든 service가 같은 순서(표는 프로젝트가 정한
순서, 한 표의 행은 기본 키 오름차순)로 잠급니다.

잠그기 전에 읽은 값으로 판단하면 그 사이에 바뀐 값을 덮어씁니다.

## 트랜잭션이 필요한 때

| 동작 | 처리 |
| --- | --- |
| 읽기만 함 | 열지 않습니다. 여러 읽기가 같은 시점이어야 하면 격리 수준을 적고 엽니다 |
| 쓰는 문장이 하나이고 판단에 저장된 값이 필요 없음 | 열지 않습니다. 문장 하나는 스스로 원자적입니다 |
| 쓰는 문장이 둘 이상 | 엽니다 |
| 저장된 값을 읽고 판단해서 씀 | 엽니다. 판단에 쓰는 행을 먼저 잠급니다 |
| 있는지, 누구의 것인지처럼 뒤에 바뀌지 않는 것만 봄 | 잠그지 않습니다. 그 사이에 지워진 경우는 제약이나 `where`가 막습니다 |

## 트랜잭션 안의 차례

| 차례 | 하는 일 |
| --- | --- |
| 1 | `lock…` query로 판단에 쓰는 행을 잠그고 그 결과를 읽습니다 |
| 2 | 판단합니다. 안 되면 여기서 거절을 돌려줍니다 |
| 3 | 씁니다 |

**거절을 돌려주면 트랜잭션은 되돌아가지 않고 커밋됩니다.**
되돌리는 것은 던진 오류뿐입니다.
그래서 모든 거절은 첫 쓰기보다 앞에 둡니다.

| 거절을 아는 때 | 처리 |
| --- | --- |
| 읽은 값으로 앎 | 잠그고 판단해서 쓰기 전에 돌려줍니다 |
| 쓰기 하나의 결과로 앎(재고가 모자라면 바뀐 행이 없음) | 그 쓰기를 맨 앞에 둡니다 |
| 쓰기 둘 이상의 결과로 앎 | 쓸 행을 `lock…` query로 모두 잠그고 function이 한 번에 판단한 뒤 씁니다 |
| 부른 service가 거절함 | 그 service를 첫 쓰기로 셉니다. 거절하는 service가 둘이면 부르지 않고 그 안의 query와 function을 직접 씁니다 |

## 잠그는 순서

여러 행을 잠그는 service는 모두 같은 순서로 잠급니다.
두 요청이 서로 다른 순서로 잠그면 DB가 한쪽을 교착 상태 오류로 끊고 그 요청은 500이 됩니다.

| 잠글 행 | 순서 |
| --- | --- |
| 표가 둘 이상 | 프로젝트 계약에 한 줄로 적은 표의 순서. `coupon → order → stock`이 그 예입니다. 어느 차례든 모든 service가 같으면 됩니다 |
| 한 표의 행이 여럿 | 기본 키의 오름차순. `orderBy`를 적은 `lock…` query 하나로 잠급니다 |
| 새로 넣는 행 | 순서에 세지 않습니다. `unique` 값이 겹칠 수 있는 행을 여럿 넣으면 그 값의 오름차순으로 넣습니다 |
| 잠글 행이 없음(다음 번호 정하기, 아직 없는 이름) | `pg_advisory_xact_lock`을 부르는 `lock…` query. 표와 함께 순서를 적은 줄에 넣습니다 |

행을 잠그는 `lock…` query는 `for("no key update")`로 잠급니다.
행을 넣으면 DB가 외래 키로 가리키는 행을 함께 잠그는데, `for("update")`는 그 잠금과 부딪혀 순서에 없던 교착을 만듭니다.
행을 지울 때만 `for("update")`를 씁니다.
값을 바꾸는 `UPDATE`도 그 행을 잠급니다.
`WHERE id IN (…)`으로 여러 행을 한 번에 고치는 문장은 잠그는 순서를 약속하지 않으므로 먼저 잠급니다.

## 유의 사항

- 콜백 안에서는 받은 `transaction`만 넘깁니다. 바깥 `database`로 쓴 문장은 다른 연결에서 따로 저장됩니다.
- `lock…`과 문장이 둘 이상인 query는 `Transaction`을 받습니다. 연결을 넘기면 컴파일이 멈춥니다.
  트랜잭션 밖에서 잠그면 그 문장이 끝나자마자 풀립니다.
- service가 받은 첫 인자가 이미 트랜잭션이면 그 안에서 연 트랜잭션은 저장점이 됩니다.
  안쪽이 던진 오류가 밖까지 나가면 함께 되돌아가고, 안쪽이 돌려준 거절은 앞의 쓰기와 함께 커밋됩니다.
- 잠근 채로 바깥을 부르지 않습니다(4.4).

참고: [PostgreSQL 문서: 행 잠금과 교착
상태](https://www.postgresql.org/docs/current/explicit-locking.html),
[PostgreSQL 문서: Read Committed](https://www.postgresql.org/docs/current/transaction-iso.html),
[Drizzle 문서: 트랜잭션](https://orm.drizzle.team/docs/transactions).

**Incorrect 1 (잠그기 전에 읽은 수량으로 재고의 차이를 계산합니다):**

```ts
// src/module/order/_service/change-order-quantity.ts
export const changeOrderQuantity = async (database: Database, params: ChangeOrderQuantityParams) => {
	const order = await findOrder(database, params.id);
	if (order === undefined) return {status: "no_order"} as const;

	const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});
	if (change.status !== "accepted") return change;

	return database.transaction(async (transaction) => {
		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});

		return {status: "changed"} as const;
	});
};
```

**Correct 1 (트랜잭션 안에서 주문을 잠그고, `Transaction` 타입이 잠금을 밖에서 부르지 못하게 합니다):**

```ts
// src/module/order/_service/change-order-quantity.ts
export const changeOrderQuantity = (database: Database, params: ChangeOrderQuantityParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const change = validateOrderQuantityChange({order, actor: params.actor, quantity: params.quantity});
		if (change.status !== "accepted") return change;

		const stock = await saveStockChange(transaction, {productId: order.productId, change: change.stockChange});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		await saveOrderQuantity(transaction, {id: order.id, quantity: params.quantity, total: change.total});

		return {status: "changed"} as const;
	});
```

```ts
// src/database/database.ts
import type {PgDatabase, PgQueryResultHKT} from "drizzle-orm/pg-core";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 데이터베이스의 타입
//
// Database  연결과 트랜잭션을 모두 전달할 수 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type Database = PgDatabase<PgQueryResultHKT>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 트랜잭션의 타입
//
// Transaction  트랜잭션만 전달할 수 있습니다. 연결을 전달한 경우, 컴파일 오류가 발생합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
```

**Incorrect 2 (주문을 넣은 뒤 거절을 돌려줘서 거절한 주문이 저장됩니다):**

```ts
// src/module/order/_service/place-order.ts
export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	const result = await database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no_product"} as const;

		const order = buildNewOrder({...params, id, price: product.price});

		await saveOrder(transaction, order);

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
```

**Correct 2 (거절을 아는 쓰기를 맨 앞에 두어 거절하면 아무것도 저장되지 않습니다):**

```ts
// src/module/order/_service/place-order.ts
export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	const id = crypto.randomUUID();

	const result = await database.transaction(async (transaction) => {
		const product = await findStock(transaction, params.productId);
		if (product === undefined) return {status: "no_product"} as const;

		const stock = await saveStockChange(transaction, {productId: params.productId, change: -params.quantity});
		if (stock === undefined) return {status: "not_enough_stock"} as const;

		const order = buildNewOrder({...params, id, price: stock.price});

		await saveOrder(transaction, order);

		return {status: "placed", order} as const;
	});
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
```

**Incorrect 3 (상품을 하나씩 빼다가 거절해서 앞에서 뺀 상품의 재고만 줄어듭니다):**

```ts
// src/module/stock/_service/pack-gift-set.ts
export const packGiftSet = (database: Database, params: PackGiftSetParams) =>
	database.transaction(async (transaction) => {
		for (const productId of params.productIds) {
			const stock = await saveStockChange(transaction, {productId, change: -params.count});
			if (stock === undefined) return {status: "not_enough_stock"} as const;
		}

		await saveStockChange(transaction, {productId: params.giftSetId, change: params.count});

		return {status: "packed"} as const;
	});
```

**Correct 3 (쓸 행을 모두 잠그고 한 번에 판단한 뒤 씁니다):**

```ts
// src/module/stock/_service/pack-gift-set.ts
import {validateGiftSetPacking} from "@/module/stock/_function/validate-gift-set-packing";
import {lockStocks} from "@/module/stock/_query/lock-stocks";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";

interface PackGiftSetParams {
	giftSetId: string;
	productIds: string[];
	count: number;
}

export const packGiftSet = (database: Database, params: PackGiftSetParams) =>
	database.transaction(async (transaction) => {
		const stocks = await lockStocks(transaction, [params.giftSetId, ...params.productIds]);
		const packing = validateGiftSetPacking({...params, stocks});
		if (packing.status !== "accepted") return packing;

		for (const productId of params.productIds) await saveStockChange(transaction, {productId, change: -params.count});

		await saveStockChange(transaction, {productId: params.giftSetId, change: params.count});

		return {status: "packed"} as const;
	});
```

```ts
// src/module/stock/_query/lock-stocks.ts
import {asc, inArray} from "drizzle-orm";

import {stockTable} from "@/database/table/stock.table";

import type {Transaction} from "@/database/database";

export const lockStocks = (transaction: Transaction, productIds: string[]) =>
	transaction.select().from(stockTable).where(inArray(stockTable.productId, productIds)).orderBy(asc(stockTable.productId)).for("no key update");
```

**Incorrect 4 (격리 수준을 적은 트랜잭션에서 한 읽기를 바깥 `database`로 해서 두 읽기의 시점이 달라집니다):**

```ts
// src/module/gift/_service/get-gift-summary.ts
export const getGiftSummary = (database: Database, params: {userId: string}) =>
	database.transaction(
		async (transaction) => {
			const orders = await loadOrders(transaction, {owner: params.userId});
			const giftCount = await countGifts(database, {receiverId: params.userId});

			return {orders, giftCount};
		},
		{isolationLevel: "repeatable read"},
	);
```

**Correct 4 (두 읽기에 받은 `transaction`을 넘깁니다):**

```ts
// src/module/gift/_service/get-gift-summary.ts
import {countGifts} from "@/module/gift/_query/count-gifts";
import {loadOrders} from "@/module/order/_query/load-orders";

import type {Database} from "@/database/database";

export const getGiftSummary = (database: Database, params: {userId: string}) =>
	database.transaction(
		async (transaction) => {
			const orders = await loadOrders(transaction, {owner: params.userId});
			const giftCount = await countGifts(transaction, {receiverId: params.userId});

			return {orders, giftCount};
		},
		{isolationLevel: "repeatable read"},
	);
```
