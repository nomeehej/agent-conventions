// src/module/refund/_service/send-refunds.ts
import {logError} from "@/module/log/_service/log-error";
import {loadUnsentRefunds} from "@/module/refund/_query/load-unsent-refunds";
import {saveRefundSent} from "@/module/refund/_query/save-refund-sent";

import type {Database} from "@/database/database";
import type {PaymentClient} from "@/module/payment/_type/payment-client";

interface SendRefundsParams {
	now: Date;
}

// ----------------------------------------------------------------------------------------
// 아직 보내지 않은 환불의 전송
//
// main.ts의 타이머가 부릅니다.
//
// 결제 회사에 보낸 뒤 표시하기 전에 멈추면 같은 환불을 다시 보냅니다.
// 결제 회사는 orderId가 같은 환불을 한 번만 처리합니다.
// ----------------------------------------------------------------------------------------
export const sendRefunds = async (database: Database, paymentClient: PaymentClient, params: SendRefundsParams) => {
	for (const refund of await loadUnsentRefunds(database)) {
		try {
			await paymentClient.refund({orderId: refund.orderId, amount: refund.amount});
			// [!code ++]
			await saveRefundSent(database, {orderId: refund.orderId, sentAt: params.now});
		} catch (error) {
			// 하나가 실패해도 나머지는 보냅니다. 실패한 환불은 다음 차례에 다시 나갑니다.
			logError({place: "send-refunds", error});
		}
	}
};
