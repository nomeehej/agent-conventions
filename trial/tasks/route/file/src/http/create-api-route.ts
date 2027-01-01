import {createRoute} from "@hono/zod-openapi";
import {createMiddleware} from "hono/factory";

import {http_status} from "@/http/_constant/http-status";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Actor} from "@/http/_type/actor";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 범위
//
// @desc  public은 누구나, member는 로그인한 사람, librarian은 사서가 부를 수 있는 주소입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type Access = "public" | "member" | "librarian";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 범위 검사
//
// @desc  로그인하지 않은 요청에는 401, 역할이 모자란 요청에는 403으로 답합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const requireAccess = (access: Access) =>
	createMiddleware<{Variables: {actor: Actor | undefined}}>(async (context, next) => {
		const actor = context.get("actor");
		if (access !== "public" && actor === undefined) return context.json({code: "no_session"}, http_status.unauthorized);
		if (access === "librarian" && actor?.role !== "librarian") return context.json({code: "no_access"}, http_status.forbidden);

		await next();
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// HTTP 계약 생성
//
// @desc  접근 범위의 검사를 붙인 OpenAPI 계약을 생성합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createApiRoute = <Route extends RouteConfig & {access: Access}>(route: Route) =>
	createRoute({...route, middleware: [requireAccess(route.access)]});
