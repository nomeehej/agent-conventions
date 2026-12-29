// src/module/order/_service/attach-order-receipt.ts
export const attachOrderReceipt = (database: Database, fileStore: FileStore, params: AttachOrderReceiptParams) =>
	database.transaction(async (transaction) => {
		const order = await lockOrder(transaction, params.id);

		if (order === undefined) return {status: "no-order"} as const;

		const attachment = validateOrderReceipt(order, params.actor);

		if (attachment.status !== "accepted") return attachment;

		// [!code error]
		const receiptKey = await fileStore.save(params.file);

		await saveOrderReceipt(transaction, {id: order.id, receiptKey});

		return {status: "attached"} as const;
	});
