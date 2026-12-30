// src/module/user/user.route.ts
export const createUserRoute = (database: Database) =>
	createApiRouter().openapi(readUserOperation, async (context) => {
		const result = await readUser(database, {id: context.req.valid("param").id, actor: getActor(context)});
		if (result.status === "no-user") return context.json(buildApiError(result.status), http_status.not_found);

		// [!code ++]
		return context.json(buildUserResponse(result.user), http_status.ok);
	});
