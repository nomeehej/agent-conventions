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

export const attachOrderReceipt = async (database: Database, fileStore: FileStore, params: AttachOrderReceiptParams) => {
	const found = await findOrder(database, params.id);

	if (found === undefined) return {status: "no-order"} as const;

	const upload = validateOrderReceipt(found, params.actor);

	if (upload.status !== "accepted") return upload;

	// [!code ++]
	const receiptKey = await fileStore.save(params.file);

	return database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);

		if (order === undefined) return {status: "no-order"} as const;

		// 파일을 올리는 동안 주문이 취소됐을 수 있어서 잠근 행으로 다시 판단합니다.
		const attachment = validateOrderReceipt(order, params.actor);

		if (attachment.status !== "accepted") return attachment;

		await saveOrderReceipt(transaction, {id: order.id, receiptKey});

		return {status: "attached"} as const;
	});
};
