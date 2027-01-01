---
layer: full
readWhen: 새 동작 명사를 쓰거나 `description`에 목록을 둘 때
---

# API의 제목과 설명에 적는 내용

`summary`는 프로젝트의 동작 명사(`조회`, `생성`, `수정`, `삭제`, `전송`)로 끝나는 30자 이하 명사구이고, `description`은
하는 일과 범위, 호출 뒤의 일, 필드 둘 이상의 규칙만 다섯 문장 안에 적습니다.
필드, 거절, 권한의 조건은 그 필드, 오류 코드 목록, `access`에만 적고 표와 함수 이름은 적지 않습니다.
응답의 `description`은 `주문 없음` 같은 명사구이고 `tags`는 모듈 이름 하나입니다.

한 사실은 한 곳에만 적습니다.
같은 조건이 필드의 설명과 API의 설명에 모두 있으면 한쪽만 고치게 되기 때문입니다.

## 구성

| 속성 | 적는 내용 |
| --- | --- |
| `summary` | 대상과 동작 명사로 끝나는 명사구. 30자 이하이고 마침표를 찍지 않습니다 |
| `description` | API가 하는 일과 그 범위, 호출한 뒤에 일어나는 일, 필드 둘 이상에 걸친 규칙 |
| 응답의 `description` | 짧은 명사구. `주문 없음`, `결제할 수 없는 주문`입니다. 빈 배열의 뜻은 한 문장으로 덧붙입니다 |
| 거절하는 응답의 `content` | `buildErrorContent`에 넘긴 오류 코드의 목록. 코드마다 예시가 하나씩 생깁니다 |
| `tags` | 모듈의 이름 하나. 태그의 표시 이름과 설명은 문서를 만드는 파일 한 곳에 적습니다 |

`summary`의 동작 명사는 프로젝트의 목록에서 선택합니다. 검사가 있으면 검사에 적은 목록이 기준입니다.
목록의 기본은 `조회`, `목록 조회`, `생성`, `수정`, `삭제`, `전송`입니다.
맞는 말이 목록에 없는 경우에만 화면의 동작 이름에서 동작 명사를 더합니다.
`주문 취소`의 `취소`, `쿠폰 종료`의 `종료`가 그 예입니다.
뜻이 같은 말은 목록에 하나만 둡니다.

## 사실마다 적는 곳

| 사실 | 적는 곳 |
| --- | --- |
| 필드 하나의 뜻, 형식, 기본값, 지정하는 조건 | 그 필드의 `description` |
| 거절 하나의 조건 | 오류 코드의 목록에 적은 조건 |
| 부를 수 있는 사람과 역할 | 계약의 `access` |
| 하는 일과 그 범위, 호출한 뒤에 일어나는 일, 필드 둘 이상에 걸친 규칙 | API의 `description` |
| 표, 잠금, 함수의 이름처럼 부르는 쪽이 모르는 구현 | 적지 않습니다 |

## API의 `description`

- 첫 문장에는 API가 하는 일을 적습니다. 주어 없이 `~합니다`로 끝냅니다.
- 이어서 대상의 범위나 호출한 뒤에 일어나는 일을 적습니다. 없으면 적지 않습니다.
- 필드 둘 이상에 걸친 규칙은 빈 줄 하나를 두고 적습니다.
- 문장은 목록의 문장까지 세어 다섯 개까지이고, 목록은 다섯 줄까지입니다.
- 요청 필드의 이름이 하나만 나오는 문장은 그 필드의 설명으로 옮깁니다.

## 유의 사항

- 글은 옛 설명을 옮기지 않고 service와 query의 코드에서 확인해 적습니다.
- 글의 언어는 프로젝트가 하나로 정합니다.
- 다음은 만들어진 OpenAPI 문서를 읽는 검사로 찾습니다.
  제목의 글자 수와 동작 명사, 문장의 수, 빠진 설명, 요청 필드의 이름이 하나만 나오는 문장입니다.

참고: [OpenAPI 3.1: Operation Object의
`summary`와 `description`](https://spec.openapis.org/oas/v3.1.0.html#operation-object),
[Google AIP-192: 짧고 빠짐없는 설명과 주어 없는 첫 문장](https://google.aip.dev/192).

**Incorrect 1 (제목이 문장이고 필드 하나의 조건과 거절의 조건을 API의 설명에 적습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/orders/{id}/payment",
			access: "member",
			tags: ["order"],
			summary: "주문을 결제하고 포인트를 적립하며, 쿠폰이나 포인트로 할인할 수 있습니다.",
			description: [
				"주문을 결제하고 상태를 결제 완료로 바꿉니다. 결제한 금액의 1%를 포인트로 적립합니다.",
				"",
				"`couponCode`와 `pointAmount`는 함께 지정할 수 없습니다.",
				"- `couponCode`를 지정하지 않은 경우, 쿠폰 없이 결제합니다.",
				"- `receiptEmail`을 지정한 경우, 그 주소로 영수증을 보냅니다.",
				"- 주문한 사람만 결제할 수 있습니다.",
				"- 이미 결제한 주문은 409로 거절합니다.",
			].join("\n"),
			request: {params: orderParamSchema, body: {required: true, content: {"application/json": {schema: payOrderSchema}}}},
			responses: {
				[http_status.no_content]: {description: "결제 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {description: "결제할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid"])},
			},
		}),
		async (context) => {
			const result = await payOrder(database, {
				...context.req.valid("json"),
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "paid") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 1 (제목은 명사구이고 설명에는 하는 일과 두 필드에 걸친 규칙만 남깁니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/orders/{id}/payment",
			access: "member",
			tags: ["order"],
			summary: "주문 결제",
			description: [
				"주문을 결제하고 상태를 결제 완료로 바꿉니다. 결제한 금액의 1%를 포인트로 적립합니다.",
				"",
				"`couponCode`와 `pointAmount`는 함께 지정할 수 없습니다.",
			].join("\n"),
			request: {params: orderParamSchema, body: {required: true, content: {"application/json": {schema: payOrderSchema}}}},
			responses: {
				[http_status.no_content]: {description: "결제 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {description: "결제할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid"])},
			},
		}),
		async (context) => {
			const result = await payOrder(database, {
				...context.req.valid("json"),
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "paid") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

**Incorrect 2 (거절의 경우를 응답의 설명에 문장으로 적어서 어떤 `code`가 오는지 알 수 없습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/orders/{id}/payment",
			access: "member",
			tags: ["order"],
			summary: "주문 결제",
			description: [
				"주문을 결제하고 상태를 결제 완료로 바꿉니다. 결제한 금액의 1%를 포인트로 적립합니다.",
				"",
				"`couponCode`와 `pointAmount`는 함께 지정할 수 없습니다.",
			].join("\n"),
			request: {params: orderParamSchema, body: {required: true, content: {"application/json": {schema: payOrderSchema}}}},
			responses: {
				[http_status.no_content]: {description: "결제 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {
					description: "이미 취소한 주문이거나, 이미 결제가 끝난 주문이라서 결제할 수 없음",
					content: {"application/json": {schema: apiErrorSchema}},
				},
			},
		}),
		async (context) => {
			const result = await payOrder(database, {
				...context.req.valid("json"),
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "paid") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 2 (응답의 설명은 명사구이고 경우마다 오류 코드의 예시가 있습니다):**

```ts
// src/module/order/order.route.ts
export const createOrderRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "post",
			path: "/orders/{id}/payment",
			access: "member",
			tags: ["order"],
			summary: "주문 결제",
			description: [
				"주문을 결제하고 상태를 결제 완료로 바꿉니다. 결제한 금액의 1%를 포인트로 적립합니다.",
				"",
				"`couponCode`와 `pointAmount`는 함께 지정할 수 없습니다.",
			].join("\n"),
			request: {params: orderParamSchema, body: {required: true, content: {"application/json": {schema: payOrderSchema}}}},
			responses: {
				[http_status.no_content]: {description: "결제 완료"},
				[http_status.forbidden]: {description: "다른 사람의 주문", content: buildErrorContent(["not_owner"])},
				[http_status.not_found]: {description: "주문 없음", content: buildErrorContent(["no_order"])},
				[http_status.conflict]: {description: "결제할 수 없는 주문", content: buildErrorContent(["already_canceled", "already_paid"])},
			},
		}),
		async (context) => {
			const result = await payOrder(database, {
				...context.req.valid("json"),
				id: context.req.valid("param").id,
				actor: getActor(context),
				now: dayjs().toDate(),
			});
			if (result.status !== "paid") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```
