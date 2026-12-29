// src/module/order/_function/can-view-order.ts
// [!code error]
import type {FoundOrder} from "@/module/order/_query/find-order";
import type {Actor} from "@/module/session/_type/actor";

export const canViewOrder = (order: FoundOrder, actor: Actor) => actor.role === "admin" || order.owner === actor.id;
