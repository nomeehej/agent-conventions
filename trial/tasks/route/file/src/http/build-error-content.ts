import {api_error} from "@/http/_constant/api-error";
import {apiErrorSchema} from "@/http/api-error.schema";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 응답의 본문 계약
//
// @desc  전달된 오류 코드마다 예시를 하나씩 둔 본문의 계약을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildErrorContent = (codes: (keyof typeof api_error)[]) => ({
	"application/json": {
		schema: apiErrorSchema,
		examples: Object.fromEntries(codes.map((code) => [code, {summary: api_error[code].description, value: {code}}])),
	},
});
