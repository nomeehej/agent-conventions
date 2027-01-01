import {OpenAPIHono} from "@hono/zod-openapi";

import {http_status} from "@/http/_constant/http-status";

import type {Actor} from "@/http/_type/actor";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API router 생성
//
// @desc  스키마에 맞지 않는 요청에 400으로 답하는 router를 생성합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createApiRouter = () =>
	new OpenAPIHono<{Variables: {actor: Actor | undefined}}>({
		defaultHook: (result, context) => {
			if (!result.success) return context.json({code: "invalid_request"}, http_status.bad_request);
		},
	});
