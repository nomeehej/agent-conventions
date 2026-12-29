// src/module/order/_service/send-order-mail.ts
import {logError} from "@/module/log/_service/log-error";

import type {Mail, MailSender} from "@/module/mail/_type/mail-sender";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 메일 전송
//
// @desc        주문 메일을 전송하며, 실패한 경우 오류를 기록합니다.
// @constraint  주문이 저장된 후에 전송하므로, 전송에 실패한 경우에도 응답은 성공으로 처리됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sendOrderMail = async (mailSender: MailSender, mail: Mail) => {
	try {
		await mailSender.send(mail);
	} catch (error) {
		// [!code ++]
		logError({place: "send-order-mail", error});
	}
};
