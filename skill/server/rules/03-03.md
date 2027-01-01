---
layer: brief
---

# 필드를 하나씩 적는 응답

응답은 `build<이름>Response` function이 내보낼 필드를 하나씩 적어 만들고, 반환 타입은 응답 스키마에서 끌어냅니다.
DB의 행과 그 전개, `omit`의 결과는 보내지 않고(이미 응답 모양으로 조립한 값은 그대로 보냄), 응답 스키마를 선언해도 남는
필드는 그대로 나갑니다.

## 판단 기준

| 보내려는 값 | 처리 |
| --- | --- |
| 표의 행 | `build<이름>Response` function이 필드를 하나씩 옮깁니다 |
| 행의 목록 | 항목마다 같은 function을 씁니다 |
| 이미 응답의 모양으로 조립한 값 | 그대로 보냅니다 |
| 행에서 몇 필드만 뺀 값(`omit`) | 쓰지 않습니다. 새 열이 자동으로 나갑니다 |

function의 반환 타입에는 응답 스키마에서 끌어낸 타입을 적습니다.
옮기지 않고 빠뜨린 필드가 있으면 컴파일이 멈춥니다.

## 도구가 잡지 못하는 것

`@hono/zod-openapi`에서 확인한 동작입니다.

| 경우 | 결과 |
| --- | --- |
| 응답 스키마에 없는 필드가 본문에 있음 | 타입 검사를 통과하고 그대로 나갑니다 |
| 계약의 응답 가운데 본문 없는 응답(204)이 있음 | 다른 응답의 본문도 타입 검사를 하지 않습니다 |

그래서 필드를 옮기는 function과 응답을 스키마로 확인하는 테스트가 함께 필요합니다.
응답의 테스트는 테스트 규칙이 정합니다.

참고: [OWASP API3:2023: 대상의 속성 수준
권한](https://api-security.owasp.org/editions/2023/en/0xa3-broken-object-property-level-authorization/).

**Incorrect 1 (표의 행을 그대로 보내서 비밀번호 해시까지 나갑니다):**

```ts
// src/module/user/user.route.ts
export const createUserRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "get",
			path: "/users/{id}",
			access: "member",
			tags: ["user"],
			summary: "사용자 조회",
			description: "사용자의 이름과 역할을 조회합니다.",
			request: {params: userParamSchema},
			responses: {
				[http_status.ok]: {description: "사용자", content: {"application/json": {schema: userSchema}}},
				[http_status.not_found]: {description: "사용자 없음", content: buildErrorContent(["no_user"])},
			},
		}),
		async (context) => {
			const result = await readUser(database, {id: context.req.valid("param").id, actor: getActor(context)});
			if (result.status !== "found") return answerRefusal(context, result);

			return context.json(result.user, http_status.ok);
		},
	);
```

**Correct 1 (내보낼 필드를 function에서 하나씩 적습니다):**

```ts
// src/module/user/user.route.ts
export const createUserRoute = (database: Database) =>
	createApiRouter().openapi(
		createApiRoute({
			method: "get",
			path: "/users/{id}",
			access: "member",
			tags: ["user"],
			summary: "사용자 조회",
			description: "사용자의 이름과 역할을 조회합니다.",
			request: {params: userParamSchema},
			responses: {
				[http_status.ok]: {description: "사용자", content: {"application/json": {schema: userSchema}}},
				[http_status.not_found]: {description: "사용자 없음", content: buildErrorContent(["no_user"])},
			},
		}),
		async (context) => {
			const result = await readUser(database, {id: context.req.valid("param").id, actor: getActor(context)});
			if (result.status !== "found") return answerRefusal(context, result);

			return context.json(buildUserResponse(result.user), http_status.ok);
		},
	);
```

```ts
// src/module/user/_function/build-user-response.ts
import type {User} from "@/module/user/_type/user";
import type {UserResponse} from "@/module/user/user.schema";

export const buildUserResponse = (user: User): UserResponse => ({id: user.id, name: user.name, role: user.role});
```
