// src/module/order/_function/can-view-order.ts
// [!code ++]
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

export const canViewOrder = (order: Order, actor: Actor) => actor.role === "admin" || order.owner === actor.id;
