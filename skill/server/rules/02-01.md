---
layer: full
readWhen: 새 흐름을 만들거나 한 함수가 두 층의 일을 할 때
---

# 의존하는 것으로 나누는 서버의 네 층

route는 입력과 요청한 사람을 읽어 service 하나를 부르고 결과를 상태 코드로 옮기며, service는 트랜잭션, 판단 호출, 후속
처리, 바깥 호출의 순서를 맡습니다.
query는 행을 읽고 쓰고 잠그기만, function은 받은 값의 판단과 계산만 하고, 읽기도 service를 거치며 층이 다른 일은 자기
파일로 나눕니다.

한 함수가 HTTP와 SQL을 함께 알면 같은 규칙을 타이머나 스크립트에서 부르지 못합니다.

## 구성

| 층 | 아는 것 | 맡는 일 | 하지 않는 일 |
| --- | --- | --- | --- |
| route | HTTP | 입력과 요청한 사람을 읽고, service 하나를 부르고, 결과를 상태 코드로 옮김 | 여러 동작 엮기, SQL |
| service | 업무의 순서 | 트랜잭션, 잠금 순서, 판단 호출, 후속 처리, 바깥 호출 | 상태 코드, SQL |
| query | DB | 행을 읽고 쓰고 잠금 | 거절의 까닭 정하기, 트랜잭션 열기 |
| function | 받은 값 | 판단과 계산, 응답 조립 | DB, HTTP, 시계, 환경 값 |

스키마, 상수, 타입은 바탕입니다. 동작이 없어서 어느 층이든 가져다 씁니다.
표 정의는 SQL을 적는 `_query`와 `_sql`이, 환경 값은 진입 파일이 가져다 씁니다(2.2).
후속 처리는 저장한 뒤 이어서 하는 메일, 알림, 캐시 비우기입니다.

## 요청 하나가 지나는 길

| 요청 | 길 |
| --- | --- |
| 쓰기 | route → service → query로 잠그고 읽음 → function이 판단 → query로 씀 → service가 후속 처리 → route |
| 읽기 | route → service → query → service가 볼 수 있는지 확인 → route |

행 여럿을 합쳐 응답을 만드는 function은 service가 부릅니다.
행 하나를 응답 하나로 옮기는 function은 핸들러가 부릅니다(3.1).

읽기도 service를 거칩니다.
보여 줘도 되는지는 업무 규칙이고, 그 규칙의 자리가 하나여야 하기 때문입니다.
query 하나를 그대로 넘기는 얇은 service가 생기지만 route마다 바로 불러도 되는지 판단하지 않습니다.

## 파일을 나누는 기준

층이 다른 일은 부르는 곳이 하나여도 자기 파일로 나눕니다.
층이 같은 보조 함수는 typescript 3.4를 따릅니다.
내보낸 함수 하나에서만 불리는 보조 함수는 그 파일 안에 둡니다.

참고: [Martin Fowler: Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html),
[Gary Bernhardt: 함수형 중심과 명령형
껍데기](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell).

**Incorrect 1 (핸들러 하나가 HTTP, 순서, SQL, 판단을 모두 맡습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "delete",
			path: "/orders/{id}",
			access: "member",
			tags: ["order"],
			summary: "주문 취소",
			description: "주문을 취소하고 재고를 되돌립니다. 주문한 사람에게 취소 메일을 보냅니다.",
			request: {params: orderParamSchema},
			responses: {
				[http_status.no_content]: {description: "취소 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {description: "취소할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid", "too_late"])},
			},
		}),
		async (context) => {
			const actor = getActor(context);
			const now = dayjs().toDate();

			const status = await database.transaction(async (transaction) => {
				const rows = await transaction.select().from(orderTable).where(eq(orderTable.id, context.req.valid("param").id)).for("no key update");
				const order = rows.at(0);
				if (order === undefined) return http_status.not_found;
				if (order.owner !== actor.id) return http_status.forbidden;
				if (order.status === "canceled") return http_status.conflict;
				if (order.status === "paid" || dayjs(now).isAfter(dayjs(order.placedAt).add(order_cancel_limit_hours, "hour"))) {
					return http_status.conflict;
				}

				await transaction.update(orderTable).set({status: "canceled", canceledAt: now}).where(eq(orderTable.id, order.id));
				await transaction.update(stockTable).set({count: sql`${stockTable.count} + ${order.quantity}`}).where(eq(stockTable.productId, order.productId));

				return http_status.no_content;
			});
			if (status !== http_status.no_content) return context.json({code: "not_canceled"}, status);

			await mailSender.send({to: actor.email, template: "order-canceled"});

			return context.body(null, status);
		},
	);
```

**Correct 1 (route는 HTTP, service는 순서, function은 판단, query는 SQL만 맡습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "delete",
			path: "/orders/{id}",
			access: "member",
			tags: ["order"],
			summary: "주문 취소",
			description: "주문을 취소하고 재고를 되돌립니다. 주문한 사람에게 취소 메일을 보냅니다.",
			request: {params: orderParamSchema},
			responses: {
				[http_status.no_content]: {description: "취소 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {description: "취소할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid", "too_late"])},
			},
		}),
		async (context) => {
			const result = await cancelOrder(database, mailSender, {
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "canceled") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

```ts
// src/module/order/_service/cancel-order.ts
import {saveStockChange} from "@/module/stock/_query/save-stock-change";
import {sendOrderMail} from "@/module/order/_service/send-order-mail";
import {validateOrderCancellation} from "@/module/order/_function/validate-order-cancellation";
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderCancellation} from "@/module/order/_query/save-order-cancellation";

import type {Database} from "@/database/database";
import type {MailSender} from "@/module/mail/_type/mail-sender";
import type {Actor} from "@/module/session/_type/actor";

interface CancelOrderParams {
	id: string;
	actor: Actor;
	now: Date;
}

export const cancelOrder = async (database: Database, mailSender: MailSender, params: CancelOrderParams) => {
	const result = await database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const cancellation = validateOrderCancellation({order, actor: params.actor, now: params.now});
		if (cancellation.status !== "accepted") return cancellation;

		await saveOrderCancellation(transaction, {id: order.id, canceledAt: params.now});
		await saveStockChange(transaction, {productId: order.productId, change: order.quantity});

		return {status: "canceled"} as const;
	});
	if (result.status !== "canceled") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-canceled"});

	return result;
};
```

```ts
// src/module/order/_function/validate-order-cancellation.ts
import dayjs from "dayjs";

import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

const order_cancel_limit_hours = 24;

interface OrderCancellationParams {
	order: Order;
	actor: Actor;
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 취소의 가능 여부 확인
//
// @desc        주문의 소유자, 상태, 경과 시간에 따라 취소할 수 있는지 확인하며, 확인 결과를 반환합니다.
// @constraint  결제된 주문은 취소할 수 없으며, 환불로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const validateOrderCancellation = (params: OrderCancellationParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not_owner"} as const;
	if (params.order.status === "canceled") return {status: "already_canceled"} as const;
	if (params.order.status === "paid") return {status: "already_paid"} as const;

	const limit = dayjs(params.order.placedAt).add(order_cancel_limit_hours, "hour");
	if (dayjs(params.now).isAfter(limit)) return {status: "too_late"} as const;

	return {status: "accepted"} as const;
};
```

```ts
// src/module/order/_query/lock-order.ts
import {eq} from "drizzle-orm";

import {orderTable} from "@/database/table/order.table";

import type {Transaction} from "@/database/database";

export const lockOrder = async (transaction: Transaction, id: string) => {
	const orders = await transaction.select().from(orderTable).where(eq(orderTable.id, id)).for("no key update");

	return orders.at(0);
};
```
