// src/app.ts
export const createApp = (database: Database) => {
	const app = createApiRouter();

	app.route("/", createOrderRoute(database, createMailSender(env_mail_url)));
	// [!code ++]
	app.route("/", createCouponRoute(database));

	// 오류의 모양을 맞추는 notFound와 onError도 여기서 붙입니다.

	return app;
};
