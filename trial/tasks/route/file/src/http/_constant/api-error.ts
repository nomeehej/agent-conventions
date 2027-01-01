import {http_status} from "@/http/_constant/http-status";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오류 코드의 목록
//
// @desc  거절의 status마다 HTTP 상태와 API 문서에 표시할 조건을 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const api_error = {
	invalid_request: {status: http_status.bad_request, description: "요청이 계약과 다름"},
	no_session: {status: http_status.unauthorized, description: "로그인 없음"},
	no_access: {status: http_status.forbidden, description: "역할 부족"},
	no_address: {status: http_status.not_found, description: "주소 없음"},
	no_loan: {status: http_status.not_found, description: "대출 없음"},
	server_error: {status: http_status.internal_server_error, description: "처리하지 못한 오류"},
} as const;
