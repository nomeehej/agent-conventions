---
layer: full
readWhen: 역할이나 `access` 값을 더하거나, 볼 수 있는 대상의 조건을 바꿀 때
checkedBy: Biome(`createRoute`와 계약 없는 `router.get`)
---

# 모든 HTTP 계약에 적는 접근 범위

모든 HTTP 계약은 `access`를 받는 `createApiRoute`로 만들어 `openapi`로 연결하고, 누구나 부르는 주소(service가 서명을
확인하는 웹훅 포함)도 `public`을 적습니다.
핸들러에서 역할을 비교하지 않고, 대상을 봐야 아는 권한은 읽은 service가 막으며 목록의 범위는 모두 읽고 거르지 않고
query의 조건으로 넘깁니다.
남의 대상은 프로젝트가 404로 정하지 않았으면 403이며, 행 하나의 판단과 목록의 조건은 같은 변경에서 함께 고칩니다.

적지 않으면 컴파일이 멈추게 해서 빠뜨린 것과 일부러 연 것을 구분합니다.

## `access`의 값

| 값 | 부를 수 있는 사람 |
| --- | --- |
| `public` | 누구나. 서명을 service가 확인하는 웹훅도 여기에 적습니다 |
| `member` | 로그인한 사람 |
| `admin`처럼 제품이 정한 역할 | 그 역할과 그보다 넓은 역할 |

값마다 지나갈 수 있는 역할을 표로 적고, 표에 없으면 막습니다.
새 값을 더하면 표를 채울 때까지 컴파일이 멈추고, 새 역할은 표에 적기 전까지 아무 데도 들어가지 못합니다.

## 검사의 자리

| 물음 | 자리 | 예 |
| --- | --- | --- |
| 로그인했는가, 역할이 되는가 | 계약의 `access`와 middleware | 쿠폰은 관리자만 끝냄 |
| 이 대상을 바꿔도 되는가 | 대상을 읽은 service나 function | 자기 주문만 취소함 |
| 목록에서 무엇이 보이는가 | service가 정해 query의 조건으로 넘김 | 관리자가 아니면 자기 주문만 읽음 |

역할만으로 아는 것은 대상을 읽기 전에 막습니다.
대상을 봐야 아는 것은 잠그거나 읽은 뒤 같은 service에서 막습니다.

## 유의 사항

- 핸들러 안에서 역할을 비교하지 않습니다. 새 주소를 만들 때 그 줄을 빠뜨려도 아무것도 멈추지 않습니다.
- 계약은 `access`를 받는 `createApiRoute`로만 만들고 `openapi`로 연결합니다.
  계약 없이 `router.get(…)`으로 만든 주소는 검사가 없습니다. 둘 다 린트가 막습니다.
- 목록을 모두 읽은 뒤 거르지 않습니다. 개수와 쪽 번호가 어긋나고 보이면 안 되는 행이 메모리에 올라옵니다.
- 남의 대상에 403으로 답할지 없는 것처럼 404로 답할지는 프로젝트 계약(그 저장소의 규칙 문서)이 정합니다.
  정하지 않았으면 403입니다. 한 대상의 모든 주소가 같게 답합니다.
- 행 하나의 판단(`canViewOrder`)과 목록의 조건은 같은 규칙입니다. 하나를 고치면 같은 변경에서 다른 하나도 고칩니다.
- 화면에서 단추를 숨겨도 서버의 검사는 그대로 둡니다.

참고: [OWASP: 기본은 거부, 모든 요청에서
확인](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
[OWASP API1:2023: 대상 수준의
권한](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/).

**Incorrect 1 (핸들러가 역할을 비교해서 빠뜨린 주소를 아무도 모릅니다):**

```ts
// src/module/coupon/coupon.route.ts
export const createCouponRoute = (database: Database) =>
	createApiRouter().openapi(
		createRoute({
			method: "delete",
			path: "/coupons/{code}",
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
			if (getActor(context).role !== "admin") return answerRefusal(context, {status: "no_permission"});

			const result = await endCoupon(database, {code: context.req.valid("param").code, now: dayjs().toDate()});
			if (result.status !== "ended") return answerRefusal(context, result);

			return context.body(null, http_status.no_content);
		},
	);
```

**Correct 1 (계약의 `access`가 필수이고 middleware가 핸들러 앞에서 막습니다):**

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
// src/http/require-access.ts
import {createMiddleware} from "hono/factory";

import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";

import type {Access} from "@/http/_type/access";
import type {ApiEnv} from "@/http/_type/api-env";
import type {Actor} from "@/module/session/_type/actor";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 검사의 상수
//
// access_roles  접근 범위마다 허용되는 역할입니다. undefined는 로그인하지 않은 상태입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const access_roles: Record<Access, readonly (Actor["role"] | undefined)[]> = {
	public: [undefined, "member", "admin"],
	member: ["member", "admin"],
	admin: ["admin"],
};

export const requireAccess = (access: Access) =>
	createMiddleware<ApiEnv>(async (context, next) => {
		const role = context.get("actor")?.role;
		if (access_roles[access].includes(role)) return next();
		if (role === undefined) return context.json(buildApiError("no_session"), http_status.unauthorized);

		return context.json(buildApiError("no_permission"), http_status.forbidden);
	});
```

**Incorrect 2 (모두 읽은 뒤 볼 수 있는 주문만 남깁니다):**

```ts
// src/module/order/_service/read-orders.ts
export const readOrders = async (database: Database, params: ReadOrdersParams) => {
	const orders = await loadOrders(database, {status: params.status, owner: undefined});

	return orders.filter((order) => canViewOrder(order, params.actor));
};
```

**Correct 2 (볼 수 있는 범위를 query의 조건으로 넘깁니다):**

```ts
// src/module/order/_service/read-orders.ts
import {loadOrders} from "@/module/order/_query/load-orders";

import type {Database} from "@/database/database";
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

interface ReadOrdersParams {
	status?: Order["status"];
	actor: Actor;
}

export const readOrders = (database: Database, params: ReadOrdersParams) =>
	loadOrders(database, {status: params.status, owner: params.actor.role === "admin" ? undefined : params.actor.id});
```
