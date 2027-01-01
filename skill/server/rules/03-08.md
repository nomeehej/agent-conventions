---
layer: brief
---

# 필드마다 적는 설명과 예시

요청과 응답의 필드(주소, 쿼리 값 포함)마다 `description`과 `example`을, 요청 본문 스키마에는 통과하는 본문 `example`을
하나 더 적습니다.
설명은 명사구로 시작해 조건을 `~인 경우, ~합니다`, 단위와 기본값을 `[unit: sec]`, `[default: 20]`, 열거 값의 뜻을 값마다
적습니다.
객체와 객체 배열은 `description`만 적고 예시는 지어낸 값을 쓰며, 필드 설명을 코드의 상자에 되풀이하지 않습니다.

## 구성

| 적는 곳 | 기준 |
| --- | --- |
| 필드의 `description` | 명사구로 시작합니다. 조건은 그 뒤에 `~인 경우, ~합니다` 문장으로 적습니다 |
| 단위와 기본값 | 설명의 끝에 `[unit: sec]`, `[default: 20]`으로 적습니다 |
| 열거 값 | 값마다 한 줄로 뜻을 적습니다 |
| 필드의 `example` | 형식에 맞는 값 하나 |
| 객체나 객체의 배열인 필드 | `description`만 적습니다. 예시는 안쪽의 필드에 적습니다 |
| 요청 본문의 `example` | 실제로 통과하는 본문 하나. 함께 지정할 수 없는 필드를 섞지 않습니다 |

요청 본문의 `example`이 없으면 문서 도구가 필드의 예시를 모아 본문을 만듭니다.
함께 지정할 수 없는 두 필드가 모두 든 본문이 예시로 나오고, 그대로 보내면 400입니다.

## 유의 사항

- 예시는 지어낸 값입니다. 실제 사용자의 이름, 주소, ID를 쓰지 않습니다.
- 뜻이 같은 필드는 문서 전체에서 같은 예시를 씁니다. 사용자의 이름이 어디서나 `Mina`인 것이 그 예입니다.
- 필드의 설명은 `description`에만 적습니다. 스키마의 상자에 같은 필드의 줄을 두지 않습니다.
  상자에는 문서에 나가지 않는 쓰임, 주의, 근거를 적습니다.
- 스키마의 상자를 어디에 두는지는 comment 1.2가 정합니다.
- 설명이나 예시가 없는 필드는 만들어진 OpenAPI 문서를 읽는 검사로 찾습니다.

참고: [OpenAPI 3.1: Media Type Object의
`example`](https://spec.openapis.org/oas/v3.1.0.html#media-type-object),
[Redocly CLI: 설명과 예시를 확인하는 규칙](https://redocly.com/docs/cli/rules/built-in-rules).

**Incorrect 1 (필드의 설명이 코드의 상자에만 있어서 문서에는 이름과 타입만 나옵니다):**

```ts
// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// couponCode    할인에 사용할 쿠폰의 코드입니다. 값이 없는 경우, 쿠폰 없이 결제합니다.
// pointAmount   할인에 사용할 포인트입니다. 1포인트는 1원입니다.
// receiptEmail  영수증을 받을 주소입니다. 값이 없는 경우, 영수증을 보내지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		couponCode: z.string().min(1).max(coupon_code_length_max).optional(),
		pointAmount: z.number().int().min(1).optional(),
		receiptEmail: z.email().optional(),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody", {example: {couponCode: "WELCOME", receiptEmail: "mina@example.com"}});
```

**Correct 1 (설명과 예시를 필드에 적고 상자에는 쓰임만 남깁니다):**

```ts
// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// @desc  주문 결제 API의 본문에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		couponCode: z.string().min(1).max(coupon_code_length_max).optional().openapi({
			description: "할인에 사용할 쿠폰의 코드. 지정하지 않은 경우, 쿠폰 없이 결제합니다.",
			example: "WELCOME",
		}),
		pointAmount: z.number().int().min(1).optional().openapi({
			description: "할인에 사용할 포인트. 1포인트는 1원입니다.",
			example: 3000,
		}),
		receiptEmail: z.email().optional().openapi({
			description: "영수증을 받을 주소. 지정하지 않은 경우, 영수증을 보내지 않습니다.",
			example: "mina@example.com",
		}),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody", {example: {couponCode: "WELCOME", receiptEmail: "mina@example.com"}});
```

**Incorrect 2 (본문의 예시가 없어서 쿠폰과 포인트를 함께 보내는 본문이 문서에 나옵니다):**

```ts
// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// @desc  주문 결제 API의 본문에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		couponCode: z.string().min(1).max(coupon_code_length_max).optional().openapi({
			description: "할인에 사용할 쿠폰의 코드. 지정하지 않은 경우, 쿠폰 없이 결제합니다.",
			example: "WELCOME",
		}),
		pointAmount: z.number().int().min(1).optional().openapi({
			description: "할인에 사용할 포인트. 1포인트는 1원입니다.",
			example: 3000,
		}),
		receiptEmail: z.email().optional().openapi({
			description: "영수증을 받을 주소. 지정하지 않은 경우, 영수증을 보내지 않습니다.",
			example: "mina@example.com",
		}),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody");
```

**Correct 2 (실제로 통과하는 본문 하나를 예시로 적습니다):**

```ts
// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// @desc  주문 결제 API의 본문에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		couponCode: z.string().min(1).max(coupon_code_length_max).optional().openapi({
			description: "할인에 사용할 쿠폰의 코드. 지정하지 않은 경우, 쿠폰 없이 결제합니다.",
			example: "WELCOME",
		}),
		pointAmount: z.number().int().min(1).optional().openapi({
			description: "할인에 사용할 포인트. 1포인트는 1원입니다.",
			example: 3000,
		}),
		receiptEmail: z.email().optional().openapi({
			description: "영수증을 받을 주소. 지정하지 않은 경우, 영수증을 보내지 않습니다.",
			example: "mina@example.com",
		}),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody", {example: {couponCode: "WELCOME", receiptEmail: "mina@example.com"}});
```
