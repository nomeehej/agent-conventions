// src/module/order/_service/read-orders.ts
export const readOrders = async (database: Database, params: ReadOrdersParams) => {
	const orders = await loadOrders(database, {status: params.status, owner: undefined});

	// [!code error]
	return orders.filter((order) => canViewOrder(order, params.actor));
};
