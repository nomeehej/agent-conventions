// src/module/order/_service/attach-order-receipt.ts
import {validateOrderReceipt} from "@/module/order/_function/validate-order-receipt";
import {findOrder} from "@/module/order/_query/find-order";
import {lockOrder} from "@/module/order/_query/lock-order";
import {saveOrderReceipt} from "@/module/order/_query/save-order-receipt";

import type {Database} from "@/database/database";
import type {FileStore} from "@/module/file/_type/file-store";
import type {Actor} from "@/module/session/_type/actor";

interface AttachOrderReceiptParams {
	id: string;
	file: Blob;
	actor: Actor;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 영수증 첨부
//
// @desc     영수증 파일을 저장한 후 주문에 첨부하며, 처리 결과를 반환합니다.
// @caution  파일을 저장하는 동안 주문의 상태가 변경될 수 있으므로, 잠금을 획득한 후 다시 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const attachOrderReceipt = async (database: Database, fileStore: FileStore, params: AttachOrderReceiptParams) => {
	const found = await findOrder(database, params.id);
	if (found === undefined) return {status: "no_order"} as const;

	const upload = validateOrderReceipt(found, params.actor);
	if (upload.status !== "accepted") return upload;

	// [!code ++]
	const receiptKey = await fileStore.save(params.file);

	return database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);
		if (order === undefined) return {status: "no_order"} as const;

		const attachment = validateOrderReceipt(order, params.actor);
		if (attachment.status !== "accepted") return attachment;

		await saveOrderReceipt(transaction, {id: order.id, receiptKey});

		return {status: "attached"} as const;
	});
};
