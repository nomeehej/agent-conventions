import {HTTPException} from "hono/http-exception";
import {routePath} from "hono/route";

import {http_status} from "@/constant/http-status";
import {createApiRouter} from "@/http/create-api-router";
import {createLoanRoute} from "@/module/loan/loan.route";
import {logError} from "@/module/log/_service/log-error";

import type {Database} from "@/database/database";
import type {ReadActor} from "@/http/_type/actor";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 앱 조립
//
// @desc  요청한 사람을 확인해 모듈의 주소를 연결하고, 없는 주소와 처리하지 못한 오류에 같은 모양으로 답하는 앱을 생성합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createApp = (database: Database, readActor: ReadActor) => {
	const app = createApiRouter();

	app.use(async (context, next) => {
		context.set("actor", await readActor(context.req.raw.headers));
		await next();
	});
	app.route("/", createLoanRoute(database));

	app.notFound((context) => context.json({code: "no_address"}, http_status.not_found));
	app.onError((error, context) => {
		if (error instanceof HTTPException && error.status < http_status.internal_server_error) {
			return context.json({code: "invalid_request"}, error.status);
		}

		logError({place: `${context.req.method} ${routePath(context, -1)}`, error});

		return context.json({code: "server_error"}, http_status.internal_server_error);
	});

	return app;
};
