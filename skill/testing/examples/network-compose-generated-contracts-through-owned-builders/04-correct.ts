// src/service/msw/handlers.ts
import type { RequestHandler } from "msw";

import { handlers } from "@/service/__kubb/msw/handlers";
import { getOrdersMockHandler } from "@/service/msw/orders/get-orders";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 공유 핸들러의 목록
//
// @caution  모든 테스트에서 공유되므로, once 또는 가변 상태를 사용하는 핸들러는 추가하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const mockHandlers = [getOrdersMockHandler, ...handlers] satisfies RequestHandler[];
