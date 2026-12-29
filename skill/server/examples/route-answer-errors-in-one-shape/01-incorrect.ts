// src/app.ts
export const createApp = (database: Database) => {
	// [!code error]
	const app = new OpenAPIHono<ApiEnv>();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));

	return app;
};
