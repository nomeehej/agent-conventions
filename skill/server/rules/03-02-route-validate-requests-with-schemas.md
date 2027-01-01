---
layer: full
readWhen: 본문의 필드가 모두 선택이거나 service도 같은 조건을 볼 때
---

# 요청만 보고 아는 조건을 거르는 스키마

요청만 보고 아는 조건(형식, 길이, 범위, 정해진 값, 필드 사이의 관계)은 `<모듈>.schema.ts`의 요청 스키마가 400으로 거르고
service에서 다시 검사하지 않습니다.
문자열은 최소와 최대 길이, 숫자는 정수 여부와 범위, 배열은 최대 개수를 이름 붙인 상수로 적고 JSON 본문의 계약에는
`required: true`를 적습니다.
요청 스키마를 응답에 다시 쓰지 않습니다.

저장된 값을 봐야 아는 조건은 service와 function이 판단합니다.

## 판단 기준

| 조건 | 자리 | 응답 |
| --- | --- | --- |
| 형식, 길이, 범위, 정해진 값, 필드 사이의 관계 | 요청 스키마 | 400 |
| 대상이 있는지, 상태가 맞는지, 중복인지, 한도가 남았는지 | service, function | 404, 409 |
| 요청한 사람의 역할 | HTTP 계약의 `access` | 401, 403 |
| 요청한 쪽에 따라 지정해야 하거나 지정할 수 없는 값 | service가 맨 앞에서 부르는 function | 400, 403 |

## 스키마에 적는 것

| 대상 | 기준 |
| --- | --- |
| JSON 본문 | 계약에 `required: true`를 적습니다. 빼면 본문 없는 요청이 검사 없이 핸들러까지 갑니다 |
| 문자열 | 최소 길이와 최대 길이를 적습니다. 빈 문자열을 받아도 되면 그 뜻을 필드의 `description`에 적습니다 |
| 숫자 | 정수인지와 최소, 최대를 적습니다 |
| 배열 | 최대 개수를 적습니다 |
| 한도의 값 | 이름 붙인 상수를 씁니다. 둘 이상의 파일이 쓰면 모듈의 `_constant`에 둡니다 |
| 모르는 필드 | 버립니다. 스키마에 적은 필드만 핸들러에 닿습니다 |

## 필수 필드가 없는 스키마

`required: true`를 적으면 본문과 `content-type`이 모두 없는 요청은 빈 객체로 검사됩니다.
필드가 모두 선택인 스키마에서는 빈 객체가 맞는 값이므로, 이 요청이 핸들러까지 갑니다.
라이브러리의 문서에 적힌 400은 빈 객체가 스키마에 맞지 않는 경우에만 해당합니다.
본문이 필수인 계약에는 `createApiRoute`에서 `content-type`을 확인하는 middleware를 붙이고, 없는 요청을 415로 거절합니다.

| 다른 방법 | 쓰지 않는 이유 |
| --- | --- |
| 필드가 하나 이상인지 `refine`으로 확인함 | 빈 객체를 보내는 정상 요청까지 거절합니다 |
| 핸들러에서 확인함 | 새 주소에서 확인이 빠질 수 있습니다 |

## 유의 사항

- 스키마가 거른 조건을 service에서 다시 검사하지 않습니다(typescript 5.4).
- 가입할 때는 요청만 보고 비밀번호를 바꿀 때는 저장된 값도 보는 조건처럼 두 곳이 함께 쓰는 조건은 function에 둡니다.
  스키마는 `refine`으로, service는 직접 그 function을 부릅니다.
- 스크립트처럼 HTTP를 거치지 않는 진입 파일은 같은 요청 스키마로 입력을 검사한 뒤 service를 부릅니다.
- 요청 스키마와 응답 스키마를 하나로 쓰지 않습니다. 한쪽에 필드를 더하면 다른 쪽이 함께 열립니다.

참고: [Zod OpenAPI Hono: 본문의 `required`와 `content-type`](https://jsr.io/@hono/zod-openapi/1.6.1/README.md).

**Incorrect 1 (요청만 보고 아는 수량의 범위를 service가 검사합니다):**

```ts
// src/module/order/_service/place-order.ts
export const placeOrder = async (database: Database, mailSender: MailSender, params: PlaceOrderParams) => {
	if (!Number.isInteger(params.quantity)) return {status: "invalid_quantity"} as const;
	if (params.quantity < 1 || params.quantity > order_quantity_max) return {status: "invalid_quantity"} as const;

	const result = await database.transaction((transaction) => savePlacedOrder(transaction, params));
	if (result.status !== "placed") return result;

	await sendOrderMail(mailSender, {to: params.actor.email, template: "order-placed"});

	return result;
};
```

**Correct 1 (수량의 범위를 요청 스키마에 적습니다):**

```ts
// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {order_quantity_max} from "@/module/order/_constant/order";
import {product_id_length_max} from "@/module/stock/_constant/stock";

export const placeOrderSchema = z.object({
	productId: z.string().min(1).max(product_id_length_max),
	quantity: z.number().int().min(1).max(order_quantity_max),
});
```

**Incorrect 2 (`required`가 없어서 본문 없는 요청이 빈 객체로 핸들러에 닿습니다):**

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
			request: {body: {content: {"application/json": {schema: placeOrderSchema}}}},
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
	);
```

**Correct 2 (`required: true`를 적어 본문 없는 요청을 거절합니다):**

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
			const result = await placeOrder(database, mailSender, {...context.req.valid("json"), actor: getActor(context), now: dayjs().toDate()});
			if (result.status !== "placed") return answerRefusal(context, result);

			return context.json(buildOrderResponse(result.order), http_status.created);
		},
	);
```

**Incorrect 3 (필드가 모두 선택인 계약에 본문 없는 요청이 통과합니다):**

```ts
// src/http/create-api-route.ts
import {createRoute} from "@hono/zod-openapi";

import {requireAccess} from "@/http/require-access";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Access} from "@/http/_type/access";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 라우트의 설정
//
// middleware  접근 검사보다 먼저 실행될 수 있으므로 전달하지 않습니다. 공통 미들웨어는 app.ts에서 등록합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ApiRouteConfig extends Omit<RouteConfig, "path" | "middleware"> {
	access: Access;
	middleware?: never;
}

export const createApiRoute = <Path extends string, Config extends ApiRouteConfig & {path: Path}>({access, ...config}: Config) =>
	createRoute({...config, "x-access": access, middleware: [requireAccess(access)] as const});
```

**Correct 3 (본문이 필수인 계약은 `content-type`이 없는 요청을 415로 거절합니다):**

```ts
// src/http/create-api-route.ts
import {createRoute} from "@hono/zod-openapi";

import {requireAccess} from "@/http/require-access";
import {requireBodyType} from "@/http/require-body-type";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Access} from "@/http/_type/access";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 라우트의 설정
//
// middleware  접근 검사보다 먼저 실행될 수 있으므로 전달하지 않습니다. 공통 미들웨어는 app.ts에서 등록합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ApiRouteConfig extends Omit<RouteConfig, "path" | "middleware"> {
	access: Access;
	middleware?: never;
}

export const createApiRoute = <Path extends string, Config extends ApiRouteConfig & {path: Path}>({access, ...config}: Config) =>
	createRoute({...config, "x-access": access, middleware: [requireAccess(access), requireBodyType(config.request)] as const});
```

```ts
// src/http/require-body-type.ts
import {createMiddleware} from "hono/factory";
import {HTTPException} from "hono/http-exception";

import {http_status} from "@/constant/http-status";

import type {RouteConfig} from "@hono/zod-openapi";
import type {ApiEnv} from "@/http/_type/api-env";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문의 형식 확인
//
// @desc        본문이 필수인 계약에 content-type이 없는 요청이 전달된 경우, 415 오류를 발생시킵니다.
// @constraint  본문과 content-type이 모두 없는 요청은 라이브러리에서 빈 객체로 검사됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const requireBodyType = (request: RouteConfig["request"]) =>
	createMiddleware<ApiEnv>(async (context, next) => {
		const isBodyRequired = request?.body?.required === true;
		if (isBodyRequired && !context.req.header("content-type")) throw new HTTPException(http_status.unsupported_media_type);

		return next();
	});
```
