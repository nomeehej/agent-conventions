// src/module/order/order.route.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 라우트 생성
//
// @desc     주문 취소 요청을 처리하는 라우트를 생성하며, 취소 결과에 따라 HTTP 응답을 반환합니다.
// @caution  응답으로 변환하지 않은 거절이 있는 경우, result.status의 satisfies에서 컴파일 오류가 발생합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const createOrderRoute = (database: Database, mailSender: MailSender) =>
	createApiRouter().openapi(cancelOrderOperation, async (context) => {
		const result = await cancelOrder(database, mailSender, {
			id: context.req.valid("param").id,
			actor: getActor(context),
			now: dayjs().toDate(),
		});
		if (result.status === "no-order") return context.json(buildApiError(result.status), http_status.not_found);
		if (result.status === "not-owner") return context.json(buildApiError(result.status), http_status.forbidden);
		if (result.status === "already-canceled") return context.json(buildApiError(result.status), http_status.conflict);
		if (result.status === "already-paid") return context.json(buildApiError(result.status), http_status.conflict);
		if (result.status === "too-late") return context.json(buildApiError(result.status), http_status.conflict);

		// [!code ++]
		result.status satisfies "canceled";

		return context.body(null, http_status.no_content);
	});
