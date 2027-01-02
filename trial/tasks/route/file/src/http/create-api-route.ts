import {createRoute} from "@hono/zod-openapi";
import {createMiddleware} from "hono/factory";

import {http_status} from "@/constant/http-status";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Actor} from "@/http/_type/actor";
import type {ApiEnv} from "@/http/_type/api-env";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 검사의 상수
//
// access_roles  접근 범위마다 허용되는 역할입니다. undefined는 로그인하지 않은 상태입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const access_roles: Record<Access, readonly (Actor["role"] | undefined)[]> = {
	public: [undefined, "member", "librarian"],
	member: ["member", "librarian"],
	librarian: ["librarian"],
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 범위
//
// public     로그인하지 않은 요청도 허용됩니다.
// member     로그인한 요청만 허용됩니다.
// librarian  사서의 요청만 허용됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type Access = "public" | "member" | "librarian";

// -----------------------------------------------------------------------------------------------------------------------------------------
// HTTP 계약 생성
//
// @desc  접근 범위의 검사를 붙인 OpenAPI 계약을 생성하며, 로그인하지 않은 요청에는 401, 역할이 부족한 요청에는 403으로 답합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createApiRoute = <Route extends RouteConfig & {access: Access}>(route: Route) =>
	createRoute({
		...route,
		middleware: [
			createMiddleware<ApiEnv>(async (context, next) => {
				const role = context.get("actor")?.role;
				if (access_roles[route.access].includes(role)) return next();
				if (role === undefined) return context.json({code: "no_session"}, http_status.unauthorized);

				return context.json({code: "no_access"}, http_status.forbidden);
			}),
		],
	});
