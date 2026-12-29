// src/module/order/_query/find-order.ts
export interface FoundOrder {
	id: string;
	owner: string;
	status: "placed" | "paid" | "canceled";
}

export const findOrder = async (database: Database, id: string): Promise<FoundOrder | undefined> => {
	const orders = await database.select().from(orderTable).where(eq(orderTable.id, id));

	return orders.at(0);
};
