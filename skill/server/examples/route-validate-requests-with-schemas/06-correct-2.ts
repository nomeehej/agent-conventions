// src/http/require-body-type.ts
import {createMiddleware} from "hono/factory";
import {HTTPException} from "hono/http-exception";

import {http_status} from "@/constant/http-status";

import type {RouteConfig} from "@hono/zod-openapi";
import type {ApiEnv} from "@/http/_type/api-env";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문의 형식 확인
//
// @desc        본문이 필수인 계약에 content-type이 없는 요청이 전달된 경우, 415 오류를 발생시킵니다.
// @constraint  본문과 content-type이 모두 없는 요청은 라이브러리에서 빈 객체로 검사됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const requireBodyType = (request: RouteConfig["request"]) =>
	createMiddleware<ApiEnv>(async (context, next) => {
		const isBodyRequired = request?.body?.required === true;
		if (isBodyRequired && !context.req.header("content-type")) throw new HTTPException(http_status.unsupported_media_type);

		return next();
	});
