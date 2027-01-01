import {api_error} from "@/http/_constant/api-error";

import type {Context} from "hono";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 거절 응답
//
// @desc  거절의 status를 code로 담아, 오류 코드의 목록에 적힌 HTTP 상태로 답합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const answerRefusal = (context: Context, refusal: {status: keyof typeof api_error}) =>
	context.json({code: refusal.status}, api_error[refusal.status].status);
