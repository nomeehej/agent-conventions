// src/module/stock/_service/request-restock-alert.ts
export const requestRestockAlert = async (database: Database, params: RequestRestockAlertParams) => {
	const stock = await findStock(database, params.productId);

	if (stock === undefined) return {status: "no-product"} as const;

	// [!code error]
	const isRequested = await hasRestockAlert(database, {productId: params.productId, userId: params.actor.id});

	if (isRequested) return {status: "already-requested"} as const;

	await saveRestockAlert(database, {productId: params.productId, userId: params.actor.id, requestedAt: params.now});

	return {status: "requested"} as const;
};
