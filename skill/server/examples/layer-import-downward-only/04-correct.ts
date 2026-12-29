// src/module/order/_service/read-order.ts
import {canViewOrder} from "@/module/order/_function/can-view-order";
import {findOrder} from "@/module/order/_query/find-order";

import type {Database} from "@/database/database";
import type {Actor} from "@/module/session/_type/actor";

interface ReadOrderParams {
	id: string;
	actor: Actor;
}

// [!code ++]
export const readOrder = async (database: Database, params: ReadOrderParams) => {
	const order = await findOrder(database, params.id);

	if (order === undefined) return {status: "no-order"} as const;
	if (!canViewOrder(order, params.actor)) return {status: "not-owner"} as const;

	return {status: "found", order} as const;
};
