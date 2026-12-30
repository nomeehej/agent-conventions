// src/http/answer-refusal.ts
import {api_error_statuses} from "@/http/_constant/api-error";
import {buildApiError} from "@/http/build-api-error";

import type {Context} from "hono";
import type {ApiEnv} from "@/http/_type/api-env";
import type {ApiErrorCode} from "@/http/_type/api-error-code";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 거절의 타입
//
// status  오류 코드입니다. api_error_statuses에 없는 이름인 경우, 컴파일 오류가 발생합니다.
// values  화면의 문구에 표시할 값입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Refusal<Code extends ApiErrorCode> {
	status: Code;
	values?: Record<string, string | number>;
}

// [!code ++]
export const answerRefusal = <Code extends ApiErrorCode>(context: Context<ApiEnv>, refusal: Refusal<Code>) =>
	context.json(buildApiError(refusal.status, refusal.values), api_error_statuses[refusal.status]);
