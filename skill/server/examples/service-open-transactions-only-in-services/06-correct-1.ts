// src/module/stock/_service/pack-gift-set.ts
import {validateGiftSetPacking} from "@/module/stock/_function/validate-gift-set-packing";
import {lockStocks} from "@/module/stock/_query/lock-stocks";
import {saveStockChange} from "@/module/stock/_query/save-stock-change";

import type {Database} from "@/database/database";

interface PackGiftSetParams {
	giftSetId: string;
	productIds: string[];
	count: number;
}

export const packGiftSet = (database: Database, params: PackGiftSetParams) =>
	database.transaction(async (transaction) => {
		// [!code ++]
		const stocks = await lockStocks(transaction, [params.giftSetId, ...params.productIds]);
		const packing = validateGiftSetPacking({...params, stocks});

		if (packing.status !== "accepted") return packing;

		for (const productId of params.productIds) await saveStockChange(transaction, {productId, change: -params.count});

		await saveStockChange(transaction, {productId: params.giftSetId, change: params.count});

		return {status: "packed"} as const;
	});
