// src/module/stock/_query/remove-restock-alerts.ts
export const removeRestockAlerts = async (database: Database, params: {productId?: string}) => {
	// [!code error]
	const condition = params.productId === undefined ? undefined : eq(restockAlertTable.productId, params.productId);

	await database.delete(restockAlertTable).where(condition);
};
