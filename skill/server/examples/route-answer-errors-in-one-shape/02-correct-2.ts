// src/app.ts
export const createApp = (database: Database) => {
	const app = createApiRouter();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

	// [!code ++]
	app.notFound((context) => context.json(buildApiError("no-address"), http_status.not_found));
	// [!code ++]
	app.onError((error, context) => {
		if (error instanceof HTTPException && error.status < http_status.internal_server_error) {
			return context.json(buildApiError("invalid-request"), error.status);
		}

		logError({place: `${context.req.method} ${routePath(context, -1)}`, error});

		return context.json(buildApiError("server-error"), http_status.internal_server_error);
	});

	return app;
};
