---
layer: full
readWhen: `onError`, `notFound`, 검증 실패나 오류 코드 목록을 바꿀 때
---

# 모든 오류에 하나로 맞춘 응답의 모양

오류는 `code`가 있는 한 모양이고, 핸들러는 `return answerRefusal(context, result)` 한 줄로 거절을 옮기며 HTTP 상태는
`http/_constant`의 코드 목록에 적습니다.
스키마 위반 400, 로그인 없음 401, 권한 없음과 남의 대상 403(존재를 숨기면 404), 없음 404, 상태 충돌 409이고 422는 쓰지
않습니다(이미 약속한 API는 유지).
거절을 더하면 계약의 `buildErrorContent` 코드도 고치고, 어느 주소나 같은 400, 401, 415, 429, 500과 `access`의 403은
`responses`에 적지 않습니다.

화면은 상태 코드나 문장이 아니라 `code`로 갈립니다.

## 상태 코드

| 상황 | 상태 코드 | 알아내는 곳 |
| --- | --- | --- |
| 요청이 스키마에 맞지 않음, JSON이 깨짐 | 400 | 요청 스키마 |
| 요청한 쪽이 지정해야 하는 값이 없음 | 400 | service가 부르는 function |
| 로그인하지 않음, 서명이 틀림 | 401 | `access` 검사, 서명을 확인하는 service |
| 역할이 모자람, 남의 대상, 요청한 쪽이 지정할 수 없는 값 | 403. 있는지도 숨기기로 한 프로젝트면 404 | `access` 검사, service |
| 대상이 없음, 주소가 없음 | 404 | service, `notFound` |
| 지금 상태와 맞지 않음(이미 취소함, 중복, 재고 부족) | 409 | service |
| 본문의 `content-type`이 없거나 계약과 다름 | 415 | 프레임워크, `http`의 middleware |
| 너무 잦은 요청 | 429 | `http`의 middleware |
| 처리하지 못한 오류 | 500 | `onError` |
| 서버가 지금 일할 수 없음(`/health`) | 503 | service |

422는 쓰지 않습니다.
요청만 보고 알면 400, 저장된 상태 때문이면 409로 갈립니다.
이미 422나 다른 상태를 약속한 API는 그 약속을 지킵니다.

## 오류가 나는 자리

| 자리 | 처리 |
| --- | --- |
| 요청 스키마 | router를 만드는 함수의 `defaultHook`. 어느 필드가 틀렸는지 화면에 필요하면 `fields` 하나만 더합니다 |
| 깨진 JSON, 틀린 `content-type` | `onError`에 닿은 500 미만의 `HTTPException`. `defaultHook`까지 오지 않습니다 |
| service의 거절 | 핸들러가 `answerRefusal` 한 줄로 옮깁니다. `status`가 그대로 `code`입니다 |
| 없는 주소 | `notFound`. 정하지 않으면 글자로만 답합니다 |
| 그 밖의 오류 | `onError`가 기록하고 500으로 답합니다. 오류의 메시지를 본문에 넣지 않습니다 |

## 거절을 옮기는 한 줄

핸들러는 성공이 아닌 결과를 `if (result.status !== "<성공>") return answerRefusal(context, result)` 한 줄로 옮깁니다.
성공이 둘이면 두 이름을 모두 비교합니다.
코드마다의 HTTP 상태는 핸들러가 아니라 오류 코드의 목록에 적습니다.

| 파일 | 맡는 일 |
| --- | --- |
| `http/_constant/api-error.ts` | 서버의 모든 오류 코드와 HTTP 상태, 문서에 표시할 조건 |
| `http/answer-refusal.ts` | 거절의 `status`로 HTTP 상태를 찾아 오류 본문으로 답합니다 |
| `http/build-error-content.ts` | 코드의 목록으로 계약의 오류 본문과 예시를 만듭니다 |

한 코드는 늘 같은 HTTP 상태로 답합니다.
같은 까닭을 두 상태로 답해야 하면 코드를 둘로 나눕니다.
이미 답하고 있는 상태가 모듈마다 다르면 HTTP 상태의 목록을 모듈의 `_constant`에 두고 `answerRefusal`의 인자로 넘깁니다.

## 컴파일이 멈추는 경우

service에 거절을 더하고 옮기지 않은 자리는 아래처럼 드러납니다.

| 빠뜨린 것 | 결과 |
| --- | --- |
| 오류 코드의 목록에 없는 `status` | `answerRefusal`에서 멈춥니다 |
| 모든 응답에 본문이 있는 계약에 적지 않은 HTTP 상태 | 핸들러에서 멈춥니다 |
| 본문 없는 응답(204)이 있는 계약에 적지 않은 HTTP 상태 | 멈추지 않습니다 |
| 같은 HTTP 상태의 `buildErrorContent`에 적지 않은 코드 | 멈추지 않습니다 |

타입 검사가 찾지 못하는 둘은 직접 확인합니다.
service에 거절을 더하면 그 service를 부르는 계약마다 `buildErrorContent`의 코드를 함께 고칩니다.

## 유의 사항

- 계약의 `responses`에는 그 주소만의 답을 적습니다.
  어느 주소나 같은 400, 401, 415, 429, 500과 `access`가 답하는 403은 적지 않습니다.
  문서에 필요하면 middleware를 붙이는 `createApiRoute`가 계약에 한 번에 더합니다.
- `status`의 낱말은 API의 약속이 됩니다. 이름을 바꾸면 화면도 함께 바꿉니다.
- 오류의 모양은 `http`에 스키마 하나로 두고 계약의 모든 오류 응답이 씁니다.

참고: [Hono 문서: `onError`와 `notFound`](https://hono.dev/docs/api/hono),
[MDN: HTTP 상태 코드](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status).

**Incorrect 1 (검증 실패, 없는 주소, 처리하지 못한 오류가 저마다 다른 모양으로 나갑니다):**

```ts
// src/app.ts
export const createApp = (database: Database) => {
	const app = new OpenAPIHono<ApiEnv>();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

	return app;
};
```

**Correct 1 (검증 실패는 router가, 나머지는 앱이 같은 모양으로 답합니다):**

```ts
// src/http/create-api-router.ts
import {OpenAPIHono} from "@hono/zod-openapi";

import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";

import type {ApiEnv} from "@/http/_type/api-env";

export const createApiRouter = () =>
	new OpenAPIHono<ApiEnv>({
		defaultHook: (result, context) => (result.success ? undefined : context.json(buildApiError("invalid_request"), http_status.bad_request)),
	});
```

```ts
// src/app.ts
export const createApp = (database: Database) => {
	const app = createApiRouter();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

	app.notFound((context) => context.json(buildApiError("no_address"), http_status.not_found));
	app.onError((error, context) => {
		if (error instanceof HTTPException && error.status < http_status.internal_server_error) {
			return context.json(buildApiError("invalid_request"), error.status);
		}

		logError({place: `${context.req.method} ${routePath(context, -1)}`, error});

		return context.json(buildApiError("server_error"), http_status.internal_server_error);
	});

	return app;
};
```

**Incorrect 2 (거절마다 `if`를 적다가 빠뜨린 거절 셋이 204로 나갑니다):**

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
			if (result.status === "no_order") return context.json(buildApiError(result.status), http_status.not_found);
			if (result.status === "not_owner") return context.json(buildApiError(result.status), http_status.forbidden);

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 2 (성공이 아니면 모두 거절로 답하고 HTTP 상태는 코드의 목록에서 찾습니다):**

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
// src/http/answer-refusal.ts
import {api_error_statuses} from "@/http/_constant/api-error";
import {buildApiError} from "@/http/build-api-error";

import type {Context} from "hono";
import type {ApiEnv} from "@/http/_type/api-env";
import type {ApiErrorCode} from "@/http/_type/api-error-code";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 거절의 타입
//
// status  오류 코드입니다. api_error_statuses에 없는 이름인 경우, 컴파일 오류가 발생합니다.
// values  화면의 문구에 표시할 값입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Refusal<Code extends ApiErrorCode> {
	status: Code;
	values?: Record<string, string | number>;
}

export const answerRefusal = <Code extends ApiErrorCode>(context: Context<ApiEnv>, refusal: Refusal<Code>) =>
	context.json(buildApiError(refusal.status, refusal.values), api_error_statuses[refusal.status]);
```

```ts
// src/http/_constant/api-error.ts
import {http_status} from "@/constant/http-status";

import type {ContentfulStatusCode} from "hono/utils/http-status";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 오류의 상수
//
// api_error_statuses   오류 코드마다의 HTTP 상태입니다. 코드의 이름은 service의 거절에서도 사용합니다.
// api_error_summaries  오류 코드마다의 조건입니다. API 문서의 예시에 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const api_error_statuses = {
	invalid_request: http_status.bad_request,
	customer_needed: http_status.bad_request,
	no_session: http_status.unauthorized,
	no_permission: http_status.forbidden,
	not_owner: http_status.forbidden,
	customer_by_admin_only: http_status.forbidden,
	no_address: http_status.not_found,
	no_order: http_status.not_found,
	no_product: http_status.not_found,
	no_coupon: http_status.not_found,
	no_user: http_status.not_found,
	not_enough_stock: http_status.conflict,
	already_canceled: http_status.conflict,
	already_paid: http_status.conflict,
	already_requested: http_status.conflict,
	already_redeemed: http_status.conflict,
	not_paid: http_status.conflict,
	not_changeable: http_status.conflict,
	too_late: http_status.conflict,
	expired: http_status.conflict,
	total_too_small: http_status.conflict,
	server_error: http_status.internal_server_error,
} as const satisfies Record<string, ContentfulStatusCode>;
export const api_error_summaries: Record<keyof typeof api_error_statuses, string> = {
	invalid_request: "형식에 맞지 않는 요청",
	customer_needed: "관리자의 요청에 customerId 없음",
	no_session: "로그인하지 않은 요청",
	no_permission: "역할이 부족한 요청",
	not_owner: "다른 사람의 주문",
	customer_by_admin_only: "고객의 요청에 customerId 지정",
	no_address: "등록되지 않은 주소",
	no_order: "해당 ID의 주문 없음",
	no_product: "해당 ID의 상품 없음",
	no_coupon: "해당 코드의 쿠폰 없음",
	no_user: "해당 ID의 사용자 없음",
	not_enough_stock: "남은 재고보다 많은 수량",
	already_canceled: "이미 취소한 주문",
	already_paid: "결제가 끝난 주문",
	already_requested: "이미 신청한 재입고 알림",
	already_redeemed: "이미 사용한 쿠폰",
	not_paid: "결제하지 않은 주문",
	not_changeable: "수량을 변경할 수 없는 주문",
	too_late: "주문한 지 24시간이 지난 주문",
	expired: "기한이 지난 쿠폰",
	total_too_small: "쿠폰의 최소 금액보다 적은 주문",
	server_error: "처리하지 못한 오류",
};
```

```ts
// src/http/build-error-content.ts
import {api_error_summaries} from "@/http/_constant/api-error";
import {apiErrorSchema} from "@/http/api-error.schema";
import {buildApiError} from "@/http/build-api-error";

import type {ApiErrorCode} from "@/http/_type/api-error-code";

export const buildErrorContent = (codes: ApiErrorCode[]) => ({
	"application/json": {
		schema: apiErrorSchema,
		examples: Object.fromEntries(codes.map((code) => [code, {summary: api_error_summaries[code], value: buildApiError(code)}])),
	},
});
```
