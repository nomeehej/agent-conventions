// src/module/coupon/_service/redeem-coupon.integration.test.ts
import dayjs from "dayjs";
import { expect, onTestFinished, test } from "vitest";

import { saveTestCoupon } from "@test/_fixture/save-test-coupon";
import { Given, Then, When } from "@test/_fixture/scenario";
import { hasDocker, startPostgres } from "@test/_fixture/start-postgres";

import { redeemCoupon } from "@/module/coupon/_service/redeem-coupon";

// [!code ++]
test.skipIf(!hasDocker && process.env.CI === undefined)("같은 쿠폰을 동시에 두 번 쓰면 하나만 성공합니다", async () => {
	Given("실제 DB 서버에 쿠폰 WELCOME을 저장했습니다");
	const server = await startPostgres();
	onTestFinished(server.stop);
	await saveTestCoupon(server.database, "WELCOME");

	When("같은 쿠폰을 동시에 두 번 씁니다");
	const params = { code: "WELCOME", total: 20_000, now: dayjs("2026-06-01T00:00:00Z").toDate() };
	const results = await Promise.all([redeemCoupon(server.database, params), redeemCoupon(server.database, params)]);

	Then("하나만 성공합니다");
	expect(results.map((result) => result.status).toSorted()).toStrictEqual(["already-redeemed", "redeemed"]);
});
