// src/module/stock/_service/pack-gift-set.ts
export const packGiftSet = (database: Database, params: PackGiftSetParams) =>
	database.transaction(async (transaction) => {
		for (const productId of params.productIds) {
			const stock = await saveStockChange(transaction, {productId, change: -params.count});

			// [!code error]
			if (stock === undefined) return {status: "not-enough-stock"} as const;
		}

		await saveStockChange(transaction, {productId: params.giftSetId, change: params.count});

		return {status: "packed"} as const;
	});
