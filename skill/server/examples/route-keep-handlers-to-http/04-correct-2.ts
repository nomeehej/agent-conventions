// src/app.ts
export const createApp = (database: Database) => {
	const app = createApiRouter();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));
	// [!code ++]
	app.route("/", createCouponRoute(database));

	return app;
};
