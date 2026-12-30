// src/http/_constant/api-error.ts
import {http_status} from "@/constant/http-status";

import type {ContentfulStatusCode} from "hono/utils/http-status";

// -----------------------------------------------------------------------------------------------------------------------------------------
// API 오류의 상수
//
// api_error_statuses   오류 코드마다의 HTTP 상태입니다. 코드의 이름은 service의 거절에서도 사용합니다.
// api_error_summaries  오류 코드마다의 조건입니다. API 문서의 예시에 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const api_error_statuses = {
	invalid_request: http_status.bad_request,
	customer_needed: http_status.bad_request,
	no_session: http_status.unauthorized,
	no_permission: http_status.forbidden,
	not_owner: http_status.forbidden,
	customer_by_admin_only: http_status.forbidden,
	no_address: http_status.not_found,
	no_order: http_status.not_found,
	no_product: http_status.not_found,
	no_coupon: http_status.not_found,
	no_user: http_status.not_found,
	not_enough_stock: http_status.conflict,
	already_canceled: http_status.conflict,
	already_paid: http_status.conflict,
	already_requested: http_status.conflict,
	already_redeemed: http_status.conflict,
	not_paid: http_status.conflict,
	not_changeable: http_status.conflict,
	too_late: http_status.conflict,
	expired: http_status.conflict,
	total_too_small: http_status.conflict,
	server_error: http_status.internal_server_error,
} as const satisfies Record<string, ContentfulStatusCode>;
// [!code ++]
export const api_error_summaries: Record<keyof typeof api_error_statuses, string> = {
	invalid_request: "형식에 맞지 않는 요청",
	customer_needed: "관리자의 요청에 customerId 없음",
	no_session: "로그인하지 않은 요청",
	no_permission: "역할이 부족한 요청",
	not_owner: "다른 사람의 주문",
	customer_by_admin_only: "고객의 요청에 customerId 지정",
	no_address: "등록되지 않은 주소",
	no_order: "해당 ID의 주문 없음",
	no_product: "해당 ID의 상품 없음",
	no_coupon: "해당 코드의 쿠폰 없음",
	no_user: "해당 ID의 사용자 없음",
	not_enough_stock: "남은 재고보다 많은 수량",
	already_canceled: "이미 취소한 주문",
	already_paid: "결제가 끝난 주문",
	already_requested: "이미 신청한 재입고 알림",
	already_redeemed: "이미 사용한 쿠폰",
	not_paid: "결제하지 않은 주문",
	not_changeable: "수량을 변경할 수 없는 주문",
	too_late: "주문한 지 24시간이 지난 주문",
	expired: "기한이 지난 쿠폰",
	total_too_small: "쿠폰의 최소 금액보다 적은 주문",
	server_error: "처리하지 못한 오류",
};
