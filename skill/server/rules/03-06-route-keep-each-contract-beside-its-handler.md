---
layer: brief
checkedBy: `check.ts --rule 3.6`(상수로 뺀 계약, 나눈 주소, 이어 부르기, 함수 이름, route 파일의 `z.object`)
---

# 핸들러 바로 앞에 적는 HTTP 계약

HTTP 계약은 상수로 빼지 않고 `.openapi(createApiRoute({…}), 핸들러)`의 첫 인자에 적고, 여러 주소는 같은 router에 이어
부릅니다.
`path`는 `/orders/{id}`처럼 주소 전체를 적고 `app.ts`는 앞부분 없이 연결합니다.

route 파일에서 내보내는 함수는 `create<모듈>Route`입니다.

계약을 상수로 빼면 주소 하나를 읽을 때마다 파일의 두 곳을 오갑니다.

| 대상 | 기준 |
| --- | --- |
| 계약 | `.openapi(createApiRoute({…}), async (context) => {…})`. 한 곳에서만 쓰므로 이름을 붙이지 않습니다 |
| 주소가 여럿인 파일 | 같은 router에 `.openapi(…)`를 이어서 부릅니다 |
| `path` | 주소 전체를 적습니다. `/orders/{id}`입니다 |
| `app.ts`의 연결 | `app.route("/", createOrderRoute(…))`. 주소의 앞부분을 여기서 붙이지 않습니다 |
| 요청과 응답의 스키마 | `<모듈>.schema.ts`에 이름을 붙여 둡니다 |

`path`에 주소의 뒷부분만 적으면 계약만 읽어서는 주소를 알 수 없고, 주소로 검색해도 그 파일이 나오지 않습니다.

**Incorrect 1 (계약 둘이 함수 위에 있어서 핸들러를 읽을 때마다 위로 올라갑니다):**

```ts
// src/module/order/order.route.ts
const placeOrderOperation = createApiRoute({
	method: "post",
	path: "/orders",
	access: "member",
	tags: ["order"],
	summary: "주문 생성",
	description: "상품을 주문하고 재고를 줄입니다. 주문한 사람에게 접수 메일을 보냅니다.",
	request: {body: {required: true, content: {"application/json": {schema: placeOrderSchema}}}},
	responses: {
		[http_status.created]: {description: "생성한 주문", content: {"application/json": {schema: orderSchema}}},
		[http_status.not_found]: {description: "상품 없음", content: buildErrorContent(["no_product"])},
		[http_status.conflict]: {description: "재고 부족", content: buildErrorContent(["not_enough_stock"])},
	},
});

const cancelOrderOperation = createApiRoute({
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
});

export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter()
		.openapi(placeOrderOperation, async (context) => {
			const result = await placeOrder(database, mailSender, {...context.req.valid("json"), actor: getActor(context), now: dayjs().toDate()});
			if (result.status !== "placed") return answerRefusal(context, result);

			return context.json(buildOrderResponse(result.order), http_status.created);
		})
		.openapi(cancelOrderOperation, async (context) => {
			const result = await cancelOrder(database, mailSender, {
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "canceled") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		});
```

**Correct 1 (계약 바로 뒤에 그 계약의 핸들러가 있습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter()
		.openapi(
			createApiRoute({
				method: "post",
				path: "/orders",
				access: "member",
				tags: ["order"],
				summary: "주문 생성",
				description: "상품을 주문하고 재고를 줄입니다. 주문한 사람에게 접수 메일을 보냅니다.",
				request: {body: {required: true, content: {"application/json": {schema: placeOrderSchema}}}},
				responses: {
					[http_status.created]: {description: "생성한 주문", content: {"application/json": {schema: orderSchema}}},
					[http_status.not_found]: {description: "상품 없음", content: buildErrorContent(["no_product"])},
					[http_status.conflict]: {description: "재고 부족", content: buildErrorContent(["not_enough_stock"])},
				},
			}),
			async (context) => {
				const result = await placeOrder(database, mailSender, {...context.req.valid("json"), actor: getActor(context), now: dayjs().toDate()});
				if (result.status !== "placed") return answerRefusal(context, result);

				return context.json(buildOrderResponse(result.order), http_status.created);
			},
		)
		.openapi(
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

**Incorrect 2 (`path`가 뒷부분뿐이라 `app.ts`를 함께 읽어야 주소를 압니다):**

```ts
// src/module/coupon/coupon.route.ts
export const createCouponRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "delete",
			path: "/{code}",
			access: "admin",
			tags: ["coupon"],
			summary: "쿠폰 종료",
			description: "쿠폰의 기한을 지금으로 바꿉니다. 종료한 쿠폰은 주문에 사용할 수 없습니다.",
			request: {params: couponParamSchema},
			responses: {
				[http_status.no_content]: {description: "종료 완료"},
				[http_status.not_found]: {description: "쿠폰 없음", content: buildErrorContent(["no_coupon"])},
			},
		}),
		async (context) => {
			const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
			if (result.status !== "ended") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 2 (`path`에 주소 전체를 적습니다):**

```ts
// src/module/coupon/coupon.route.ts
export const createCouponRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "delete",
			path: "/coupons/{code}",
			access: "admin",
			tags: ["coupon"],
			summary: "쿠폰 종료",
			description: "쿠폰의 기한을 지금으로 바꿉니다. 종료한 쿠폰은 주문에 사용할 수 없습니다.",
			request: {params: couponParamSchema},
			responses: {
				[http_status.no_content]: {description: "종료 완료"},
				[http_status.not_found]: {description: "쿠폰 없음", content: buildErrorContent(["no_coupon"])},
			},
		}),
		async (context) => {
			const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
			if (result.status !== "ended") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```
