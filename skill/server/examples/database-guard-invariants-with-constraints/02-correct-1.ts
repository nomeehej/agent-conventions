// src/module/stock/_service/request-restock-alert.ts
import {findStock} from "@/module/stock/_query/find-stock";
import {saveRestockAlert} from "@/module/stock/_query/save-restock-alert";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface RequestRestockAlertParams {
	productId: string;
	actor: Actor;
	now: Date;
}

export const requestRestockAlert = async (database: Database, params: RequestRestockAlertParams) => {
	const stock = await findStock(database, params.productId);

	if (stock === undefined) return {status: "no-product"} as const;

	const alert = await saveRestockAlert(database, {productId: params.productId, userId: params.actor.id, requestedAt: params.now});

	// [!code ++]
	if (alert === undefined) return {status: "already-requested"} as const;

	return {status: "requested"} as const;
};
