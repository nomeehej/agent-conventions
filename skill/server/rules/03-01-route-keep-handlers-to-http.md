---
layer: full
readWhen: 파일, 웹훅, 오래 열린 연결, 요청한 쪽에 따른 규칙을 만들 때
---

# HTTP의 번역만 맡는 핸들러

핸들러는 검증된 입력(`context.req.valid`), 요청한 사람, 지금 시각을 읽어 service 하나를 부르고, 거절과 성공을 HTTP로
옮기기만 합니다.
둘째 service 호출, 저장 뒤의 메일, 저장된 값이나 요청한 쪽에 따른 거절은 service에 두고, 행 하나를 응답 하나로 바꾸는
function만 핸들러가 부릅니다.

HTTP 계약은 주소, 요청, 응답, 접근 범위를 적은 OpenAPI operation입니다.

## 핸들러가 하는 일

| 차례 | 하는 일 | Hono |
| --- | --- | --- |
| 1 | 검증된 입력과 요청한 사람, 지금 시각을 읽습니다 | `context.req.valid("json")`, `getActor(context)`, `dayjs().toDate()` |
| 2 | service 하나를 부릅니다 | `await placeOrder(database, mailSender, {…})` |
| 3 | 거절을 한 줄로 옮깁니다 | `if (result.status !== "placed") return answerRefusal(context, result)` |
| 4 | 성공을 응답으로 옮깁니다 | `context.json(…, http_status.created)` |

## 핸들러에 두지 않는 것

| 핸들러에 있는 것 | 옮기는 자리 |
| --- | --- |
| 두 번째 service나 query 호출 | 둘을 부르는 service 하나 |
| 저장한 뒤 보내는 메일, 알림, 캐시 비우기 | 저장하는 service의 끝 |
| 저장된 값에 따른 거절 | service나 function |
| 요청한 쪽에 따라 다른 요청의 규칙 | service가 맨 앞에서 부르는 판단 function |
| 행 여럿을 거르거나 합치는 계산 | function |

행 하나를 응답 하나로 바꾸는 function은 핸들러에서 부릅니다. 목록이면 `map`으로 부릅니다.
어떤 필드를 내보낼지는 HTTP 계약이기 때문입니다(3.3).

## 요청한 쪽에 따라 다른 규칙

관리자는 고객을 지정해야 하고 고객은 지정할 수 없는 요청처럼, 지정하는 값이 요청한 쪽에 따라 달라지는 경우가 있습니다.
핸들러는 요청한 쪽을 service의 인자로 넘기기만 합니다.
service는 `_function`의 판단 함수를 맨 앞에서 부르고, 거절이면 그대로 돌려줍니다.
핸들러에서 거절하면 스크립트나 다른 service가 같은 동작을 부를 때 그 규칙을 지나칩니다.

## JSON이 아닌 입출력

| 주소 | 핸들러가 하는 일 |
| --- | --- |
| 파일을 받음 | 스키마에서 `multipart/form-data`로 파일의 크기와 종류를 거르고 `File`을 service에 넘깁니다 |
| 서명된 웹훅을 받음 | 본문을 글자 그대로 읽어 서명과 함께 그 통로의 service에 넘깁니다. 그 service가 서명을 확인하고 해석한 뒤 바꿀 표의 service를 부릅니다 |
| 오래 열린 연결(SSE, WebSocket) | service가 만든 구독 객체에 등록하고 온 값을 스트림에 적습니다. 끊기면 등록을 지웁니다 |

## route의 연결

route 파일은 의존을 받는 `create<모듈>Route` 함수 하나를 내보냅니다.
`app.ts`가 그 함수를 불러 `app.route("/", …)`로 연결합니다.
계약의 위치와 주소를 적는 방법은 3.6이 정합니다.

참고: [Hono 문서: 큰 앱을
`app.route()`로 나누기](https://hono.dev/docs/guides/best-practices#building-a-larger-application).

**Incorrect 1 (접수 메일을 핸들러가 기억해서 이어 붙입니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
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
			const actor = getActor(context);
			const result = await placeOrder(database, {...context.req.valid("json"), actor, now: dayjs().toDate()});
			if (result.status !== "placed") return answerRefusal(context, result);

			await sendOrderMail(mailSender, {to: actor.email, template: "order-placed"});

			return context.json(buildOrderResponse(result.order), http_status.created);
		},
	);
```

**Correct 1 (service 하나를 부르고 결과만 옮깁니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(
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
			const result = await placeOrder(database, mailSender, {
				...context.req.valid("json"),
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "placed") return answerRefusal(context, result);

			return context.json(buildOrderResponse(result.order), http_status.created);
		},
	);
```

**Incorrect 2 (관리자와 고객에게 다른 규칙을 핸들러만 확인하고 service는 확인하지 않습니다):**

```ts
// src/module/inquiry/inquiry.route.ts
export const createInquiryRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/inquiries",
			access: "member",
			tags: ["inquiry"],
			summary: "문의 전송",
			description: "문의 대화에 글을 추가합니다.",
			request: {body: {required: true, content: {"application/json": {schema: sendInquirySchema}}}},
			responses: {
				[http_status.no_content]: {description: "전송 완료"},
				[http_status.bad_request]: {description: "고객 누락", content: buildErrorContent(["customer_needed"])},
				[http_status.forbidden]: {description: "지정할 수 없는 고객", content: buildErrorContent(["customer_by_admin_only"])},
			},
		}),
		async (context) => {
			const body = context.req.valid("json");
			const actor = getActor(context);
			if (actor.role === "admin" && body.customerId === undefined) return answerRefusal(context, {status: "customer_needed"});
			if (actor.role === "member" && body.customerId !== undefined) return answerRefusal(context, {status: "customer_by_admin_only"});

			await sendInquiry(database, {...body, actor, now: dayjs().toDate()});

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 2 (service가 판단 함수를 맨 앞에서 부르고 핸들러의 거절은 한 줄입니다):**

```ts
// src/module/inquiry/inquiry.route.ts
export const createInquiryRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/inquiries",
			access: "member",
			tags: ["inquiry"],
			summary: "문의 전송",
			description: "문의 대화에 글을 추가합니다.",
			request: {body: {required: true, content: {"application/json": {schema: sendInquirySchema}}}},
			responses: {
				[http_status.no_content]: {description: "전송 완료"},
				[http_status.bad_request]: {description: "고객 누락", content: buildErrorContent(["customer_needed"])},
				[http_status.forbidden]: {description: "지정할 수 없는 고객", content: buildErrorContent(["customer_by_admin_only"])},
			},
		}),
		async (context) => {
			const result = await sendInquiry(database, {...context.req.valid("json"), actor: getActor(context), now: dayjs().toDate()});
			if (result.status !== "sent") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

```ts
// src/module/inquiry/_service/send-inquiry.ts
import {validateInquiryRequest} from "@/module/inquiry/_function/validate-inquiry-request";
import {saveInquiry} from "@/module/inquiry/_query/save-inquiry";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface SendInquiryParams {
	text: string;
	customerId?: string;
	actor: Actor;
	now: Date;
}

export const sendInquiry = async (database: Database, params: SendInquiryParams) => {
	const request = validateInquiryRequest({role: params.actor.role, customerId: params.customerId});
	if (request.status !== "accepted") return request;

	await saveInquiry(database, {
		customerId: params.customerId ?? params.actor.id,
		writerId: params.actor.id,
		text: params.text,
		sentAt: params.now,
	});

	return {status: "sent"} as const;
};
```

```ts
// src/module/inquiry/_function/validate-inquiry-request.ts
import type {Actor} from "@/module/session/_type/actor";

interface InquiryRequestParams {
	role: Actor["role"];
	customerId: string | undefined;
}

export const validateInquiryRequest = (params: InquiryRequestParams) => {
	if (params.role === "admin" && params.customerId === undefined) return {status: "customer_needed"} as const;
	if (params.role === "member" && params.customerId !== undefined) return {status: "customer_by_admin_only"} as const;

	return {status: "accepted"} as const;
};
```

**Incorrect 3 (route 파일이 연결을 직접 만들어 테스트가 다른 DB를 넣지 못합니다):**

```ts
// src/module/coupon/coupon.route.ts
const database = createDatabase(env_database_url);

export const couponRoute = createApiRouter().openapi(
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

**Correct 3 (의존을 받는 함수를 내보내고 `app.ts`가 연결합니다):**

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

```ts
// src/app.ts
export const createApp = (database: Database) => {
	const app = createApiRouter();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));
	app.route("/", createCouponRoute(database));

	return app;
};
```
