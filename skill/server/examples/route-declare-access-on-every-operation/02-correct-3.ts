// src/http/require-access.ts
import {createMiddleware} from "hono/factory";

import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";

import type {Access} from "@/http/_type/access";
import type {ApiEnv} from "@/http/_type/api-env";
import type {Actor} from "@/module/session/_type/actor";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 접근 검사의 상수
//
// access_roles  접근 범위마다 허용되는 역할입니다. undefined는 로그인하지 않은 상태입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const access_roles: Record<Access, readonly (Actor["role"] | undefined)[]> = {
	public: [undefined, "member", "admin"],
	member: ["member", "admin"],
	admin: ["admin"],
};

// [!code ++]
export const requireAccess = (access: Access) =>
	createMiddleware<ApiEnv>(async (context, next) => {
		const role = context.get("actor")?.role;
		if (access_roles[access].includes(role)) return next();
		if (role === undefined) return context.json(buildApiError("no-session"), http_status.unauthorized);

		return context.json(buildApiError("no-permission"), http_status.forbidden);
	});
