// src/module/order/_service/send-order-mail.ts
import {logError} from "@/module/log/_service/log-error";

import type {Mail, MailSender} from "@/module/mail/_type/mail-sender";

export const sendOrderMail = async (mailSender: MailSender, mail: Mail) => {
	try {
		await mailSender.send(mail);
	} catch (error) {
		// 주문은 이미 저장됐으므로 메일이 실패해도 응답은 성공입니다.
		// [!code ++]
		logError({place: "send-order-mail", error});
	}
};
