import {OpenAPIHono} from "@hono/zod-openapi";

import {http_status} from "@/constant/http-status";

import type {ApiEnv} from "@/http/_type/api-env";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API router 생성
//
// @desc  스키마에 맞지 않는 요청에 400으로 답하는 router를 생성합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createApiRouter = () =>
	new OpenAPIHono<ApiEnv>({
		defaultHook: (result, context) => {
			if (!result.success) return context.json({code: "invalid_request"}, http_status.bad_request);
		},
	});
