// src/service/msw/handlers.ts
import type { RequestHandler } from "msw";

import { handlers } from "@/service/__kubb/msw/handlers";
import { getOrdersMockHandler } from "@/service/msw/orders/get-orders";

// ----------------------------------------------------------------------------------------
// 개발, mock 앱 E2E, integration의 반복 응답
//
// once, generator, 공유 가변 상태는 제외합니다.
// ----------------------------------------------------------------------------------------
// [!code ++]
export const mockHandlers = [getOrdersMockHandler, ...handlers] satisfies RequestHandler[];
