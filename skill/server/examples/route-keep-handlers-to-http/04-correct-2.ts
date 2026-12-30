// src/module/inquiry/_service/send-inquiry.ts
import {validateInquiryRequest} from "@/module/inquiry/_function/validate-inquiry-request";
import {saveInquiry} from "@/module/inquiry/_query/save-inquiry";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface SendInquiryParams {
	text: string;
	customerId?: string;
	actor: Actor;
	now: Date;
}

export const sendInquiry = async (database: Database, params: SendInquiryParams) => {
	// [!code ++]
	const request = validateInquiryRequest({role: params.actor.role, customerId: params.customerId});
	if (request.status !== "accepted") return request;

	await saveInquiry(database, {
		customerId: params.customerId ?? params.actor.id,
		writerId: params.actor.id,
		text: params.text,
		sentAt: params.now,
	});

	return {status: "sent"} as const;
};
