// src/route/order/order.integration.test.ts
import { serve } from "@hono/node-server";
import { afterEach, beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema } from "@/route/order/order-schema";

let server: ReturnType<typeof serve>;

beforeEach(async () => {
	// [!code error]
	server = serve({ fetch: createApp(await createTestDatabase()).fetch, port: 4010 });
});

afterEach(() => {
	server.close();
});

test("주문이 없으면 빈 목록을 돌려준다", async () => {
	// WHEN 열어 둔 포트로 주문 목록 조회
	const response = await fetch("http://localhost:4010/orders");

	// THEN 200과 빈 목록
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
