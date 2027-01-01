import {z} from "@hono/zod-openapi";

import type {api_error} from "@/http/_constant/api-error";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 응답의 본문 계약
//
// @desc  전달된 오류 코드 가운데 하나를 code로 갖는 본문의 계약을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildErrorContent = (codes: (keyof typeof api_error)[]) => ({
	"application/json": {schema: z.object({code: z.enum(codes).openapi({description: "오류 코드", example: codes[0]})})},
});
