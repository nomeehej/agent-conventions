import {http_status} from "@/http/_constant/http-status";

import type {ApiErrorCode} from "@/http/_type/api-error-code";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 오류의 상수
//
// api_error_statuses   오류 코드마다의 HTTP 상태입니다. 코드의 이름은 service의 거절에서도 사용합니다.
// api_error_summaries  오류 코드마다의 조건입니다. API 문서의 예시에 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const api_error_statuses = {
	invalid_request: http_status.bad_request,
	no_session: http_status.unauthorized,
	no_access: http_status.forbidden,
	no_address: http_status.not_found,
	no_loan: http_status.not_found,
	server_error: http_status.internal_server_error,
} as const;
export const api_error_summaries: Record<ApiErrorCode, string> = {
	invalid_request: "요청이 계약과 다름",
	no_session: "로그인 없음",
	no_access: "역할 부족",
	no_address: "주소 없음",
	no_loan: "대출 없음",
	server_error: "처리하지 못한 오류",
};
