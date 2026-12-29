// src/http/create-api-route.ts
import {createRoute} from "@hono/zod-openapi";

import {requireAccess} from "@/http/require-access";

import type {RouteConfig} from "@hono/zod-openapi";
import type {Access} from "@/http/_type/access";

interface ApiRouteConfig extends Omit<RouteConfig, "path" | "middleware"> {
	access: Access;
	// 여기서 받으면 접근 검사보다 먼저 돌 수 있어서 막습니다. 공통 middleware는 app.ts가 붙입니다.
	middleware?: never;
}

// [!code ++]
export const createApiRoute = <Path extends string, Config extends ApiRouteConfig & {path: Path}>({access, ...config}: Config) =>
	createRoute({...config, "x-access": access, middleware: [requireAccess(access)] as const});
