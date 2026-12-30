// src/http/create-api-router.ts
import {OpenAPIHono} from "@hono/zod-openapi";

import {http_status} from "@/constant/http-status";
import {buildApiError} from "@/http/build-api-error";

import type {ApiEnv} from "@/http/_type/api-env";

export const createApiRouter = () =>
	new OpenAPIHono<ApiEnv>({
		// [!code ++]
		defaultHook: (result, context) => (result.success ? undefined : context.json(buildApiError("invalid-request"), http_status.bad_request)),
	});
