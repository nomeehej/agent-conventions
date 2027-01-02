import {api_error_statuses} from "@/http/_constant/api-error";

import type {Context} from "hono";
import type {ApiErrorCode} from "@/http/_type/api-error-code";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 거절의 타입
//
// status  오류 코드입니다. api_error_statuses에 없는 이름인 경우, 컴파일 오류가 발생합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Refusal<Code extends ApiErrorCode> {
	status: Code;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 거절 응답
//
// @desc  거절의 status를 code로 담아, 오류 코드의 목록에 적힌 HTTP 상태로 답합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const answerRefusal = <Code extends ApiErrorCode>(context: Context, refusal: Refusal<Code>) =>
	context.json({code: refusal.status}, api_error_statuses[refusal.status]);
