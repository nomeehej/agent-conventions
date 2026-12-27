// src/database/order/lock-order.integration.test.ts
import { expect, onTestFinished, test } from "vitest";

import { hasDocker, startPostgres } from "@test/_fixture/start-postgres";

import { lockOrder } from "@/database/order/lock-order";
import { saveOrder } from "@/database/order/save-order";

// [!code ++]
test.skipIf(!hasDocker && process.env.CI === undefined)("같은 주문을 동시에 두 번 잠그면 하나만 성공한다", async () => {
	// GIVEN 실제 DB 서버에 저장한 주문
	const server = await startPostgres();
	onTestFinished(server.stop);
	await saveOrder(server.database, { id: "order-1", status: "placed" });

	// WHEN 같은 주문을 동시에 두 번 잠금
	const results = await Promise.all([lockOrder(server.database, "order-1"), lockOrder(server.database, "order-1")]);

	// THEN 하나만 성공
	expect(results.toSorted()).toStrictEqual([false, true]);
});
