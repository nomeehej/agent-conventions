// src/module/order/_service/read-orders.ts
import {loadOrders} from "@/module/order/_query/load-orders";

import type {Database} from "@/database/database";
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

interface ReadOrdersParams {
	status?: Order["status"];
	actor: Actor;
}

export const readOrders = (database: Database, params: ReadOrdersParams) =>
	// [!code ++]
	loadOrders(database, {status: params.status, owner: params.actor.role === "admin" ? undefined : params.actor.id});
