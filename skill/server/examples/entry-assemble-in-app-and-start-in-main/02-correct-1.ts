// src/app.ts
import {HTTPException} from "hono/http-exception";
import {routePath} from "hono/route";

import {env_mail_url} from "@/config/env";
import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";
import {createApiRouter} from "@/http/create-api-router";
import {readSession} from "@/http/read-session";
import {createCouponRoute} from "@/module/coupon/coupon.route";
import {logError} from "@/module/log/_service/log-error";
import {createMailSender} from "@/module/mail/_service/create-mail-sender";
import {createOrderRoute} from "@/module/order/order.route";
import {createSessionRoute} from "@/module/session/session.route";

import type {Database} from "@/database/database";

// [!code ++]
export const createApp = (database: Database) => {
	const app = createApiRouter();
	const mailSender = createMailSender(env_mail_url);

	app.use(readSession(database));
	app.route("/", createSessionRoute(database));
	app.route("/", createOrderRoute(database, mailSender));
	app.route("/", createCouponRoute(database));

	app.notFound((context) => context.json(buildApiError("no_address"), http_status.not_found));
	app.onError((error, context) => {
		if (error instanceof HTTPException && error.status < http_status.internal_server_error) {
			return context.json(buildApiError("invalid_request"), error.status);
		}

		logError({place: `${context.req.method} ${routePath(context, -1)}`, error});

		return context.json(buildApiError("server_error"), http_status.internal_server_error);
	});

	return app;
};
