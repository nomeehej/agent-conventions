// src/module/coupon/_service/redeem-coupon.integration.test.ts
import dayjs from "dayjs";
import { expect, onTestFinished, test } from "vitest";

import { saveTestCoupon } from "@test/_fixture/save-test-coupon";
import { hasDocker, startPostgres } from "@test/_fixture/start-postgres";

import { redeemCoupon } from "@/module/coupon/_service/redeem-coupon";

// [!code ++]
test.skipIf(!hasDocker && process.env.CI === undefined)("같은 쿠폰을 동시에 두 번 쓰면 하나만 성공한다", async () => {
	// GIVEN 실제 DB 서버에 저장한 쿠폰
	const server = await startPostgres();
	onTestFinished(server.stop);
	await saveTestCoupon(server.database, "WELCOME");

	// WHEN 같은 쿠폰을 동시에 두 번 사용
	const params = { code: "WELCOME", total: 20_000, now: dayjs("2026-06-01T00:00:00Z").toDate() };
	const results = await Promise.all([redeemCoupon(server.database, params), redeemCoupon(server.database, params)]);

	// THEN 하나만 성공
	expect(results.map((result) => result.status).toSorted()).toStrictEqual(["already-redeemed", "redeemed"]);
});
