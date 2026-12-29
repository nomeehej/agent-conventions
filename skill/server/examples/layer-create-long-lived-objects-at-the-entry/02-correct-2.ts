// src/module/mail/_type/mail-sender.ts
export interface Mail {
	to: string;
	template: "order-placed" | "order-canceled";
}

// [!code ++]
export interface MailSender {
	send: (mail: Mail) => Promise<void>;
}
