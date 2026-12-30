// src/module/inquiry/_function/validate-inquiry-request.ts
import type {Actor} from "@/module/session/_type/actor";

interface InquiryRequestParams {
	role: Actor["role"];
	customerId: string | undefined;
}

// [!code ++]
export const validateInquiryRequest = (params: InquiryRequestParams) => {
	if (params.role === "admin" && params.customerId === undefined) return {status: "customer_needed"} as const;
	if (params.role === "member" && params.customerId !== undefined) return {status: "customer_by_admin_only"} as const;

	return {status: "accepted"} as const;
};
