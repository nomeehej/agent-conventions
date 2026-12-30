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

			// [!code ++]
			return context.json(buildUserResponse(result.user), http_status.ok);
		},
	);
