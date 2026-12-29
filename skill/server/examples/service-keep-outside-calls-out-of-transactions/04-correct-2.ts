// src/module/refund/_service/send-refunds.ts
import {logError} from "@/module/log/_service/log-error";
import {loadUnsentRefunds} from "@/module/refund/_query/load-unsent-refunds";
import {saveRefundSent} from "@/module/refund/_query/save-refund-sent";

import type {Database} from "@/database/database";
import type {PaymentClient} from "@/module/payment/_type/payment-client";

interface SendRefundsParams {
	now: Date;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 환불 요청 전송
//
// @desc        전송되지 않은 환불을 결제 회사에 차례로 요청하며, 요청한 시각을 저장합니다.
// @constraint  결제 회사의 API는 orderId가 같은 환불을 한 번만 처리합니다.
// @constraint  요청에 실패한 환불이 있는 경우에도 나머지를 계속 요청하며, 실패한 환불은 다음 실행에서 다시 요청합니다.
// @caution     요청한 후 시각을 저장하기 전에 서버가 종료된 경우, 같은 환불이 다시 요청됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sendRefunds = async (database: Database, paymentClient: PaymentClient, params: SendRefundsParams) => {
	for (const refund of await loadUnsentRefunds(database)) {
		try {
			await paymentClient.refund({orderId: refund.orderId, amount: refund.amount});
			// [!code ++]
			await saveRefundSent(database, {orderId: refund.orderId, sentAt: params.now});
		} catch (error) {
			logError({place: "send-refunds", error});
		}
	}
};
