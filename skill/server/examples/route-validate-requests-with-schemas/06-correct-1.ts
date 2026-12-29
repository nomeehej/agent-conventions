// src/http/create-api-route.ts
import {createRoute} from "@hono/zod-openapi";

import {requireAccess} from "@/http/require-access";
import {requireBodyType} from "@/http/require-body-type";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Access} from "@/http/_type/access";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 라우트의 설정
//
// middleware  접근 검사보다 먼저 실행될 수 있으므로 전달하지 않습니다. 공통 미들웨어는 app.ts에서 등록합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ApiRouteConfig extends Omit<RouteConfig, "path" | "middleware"> {
	access: Access;
	middleware?: never;
}

export const createApiRoute = <Path extends string, Config extends ApiRouteConfig & {path: Path}>({access, ...config}: Config) =>
	// [!code ++]
	createRoute({...config, "x-access": access, middleware: [requireAccess(access), requireBodyType(config.request)] as const});
