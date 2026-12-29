// src/service/msw/orders/get-orders.ts
import { createGetOrdersStatus200 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler, getOrdersHandlerResponse200 } from "@/service/__kubb/msw/orders/get-orders-handler";
import { mockOrders } from "@/service/mock/mock-orders";

// [!code ++]
export const getOrdersMockHandler = getOrdersHandler(() => getOrdersHandlerResponse200(createGetOrdersStatus200(mockOrders())));
