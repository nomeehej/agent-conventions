// src/module/mail/_service/send-mail.ts
import {env_mail_url} from "@/config/env";

// [!code error]
const endpoint = new URL("/messages", env_mail_url);

export const sendMail = async (mail: Mail) => {
	const response = await fetch(endpoint, {method: "POST", body: JSON.stringify(mail)});

	if (!response.ok) throw new Error(`메일 서버가 ${response.status}로 답했습니다`);
};
