// src/http/build-error-content.ts
import {api_error_summaries} from "@/http/_constant/api-error";
import {apiErrorSchema} from "@/http/api-error.schema";
import {buildApiError} from "@/http/build-api-error";

import type {ApiErrorCode} from "@/http/_type/api-error-code";

// [!code ++]
export const buildErrorContent = (codes: ApiErrorCode[]) => ({
	"application/json": {
		schema: apiErrorSchema,
		examples: Object.fromEntries(codes.map((code) => [code, {summary: api_error_summaries[code], value: buildApiError(code)}])),
	},
});
