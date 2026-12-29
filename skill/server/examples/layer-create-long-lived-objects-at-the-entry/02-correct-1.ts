// src/module/mail/_service/create-mail-sender.ts
import type {MailSender} from "@/module/mail/_type/mail-sender";

const mail_timeout_ms = 5000;

// [!code ++]
export const createMailSender = (baseUrl: string): MailSender => {
	const endpoint = new URL("/messages", baseUrl);

	return {
		send: async (mail) => {
			const response = await fetch(endpoint, {
				method: "POST",
				headers: {"content-type": "application/json"},
				body: JSON.stringify(mail),
				signal: AbortSignal.timeout(mail_timeout_ms),
			});

			if (!response.ok) throw new Error(`메일 서버가 ${response.status}로 답했습니다`);
		},
	};
};
