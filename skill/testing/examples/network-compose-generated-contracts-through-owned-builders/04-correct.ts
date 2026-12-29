// src/service/msw/handlers.ts
import type { RequestHandler } from "msw";

import { handlers } from "@/service/__kubb/msw/handlers";
import { getOrdersMockHandler } from "@/service/msw/orders/get-orders";

// 공유하는 목록이라 once와 가변 상태를 쓰는 handler는 두지 않습니다.
// [!code ++]
export const mockHandlers = [getOrdersMockHandler, ...handlers] satisfies RequestHandler[];
