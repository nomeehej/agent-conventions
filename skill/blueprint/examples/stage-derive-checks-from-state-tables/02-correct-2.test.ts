// test/1-coupon-list/1.1-coupon-list.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { createGetCouponsStatus200 } from "@/service/__kubb/mock/coupons/get-coupons";
import { getCouponsHandler } from "@/service/__kubb/msw/coupons/get-coupons-handler";
import { mockCoupons } from "@/service/mock/mock-coupons";

// [!code ++]
test("[CPL-012] 쿠폰이 없으면 안내와 초기화 버튼이 표시됩니다", { tag: ["@mid", "@negative"] }, async ({ mockApi, page }) => {
	Given("서버가 빈 쿠폰 목록을 응답합니다");
	mockApi.use(getCouponsHandler(createGetCouponsStatus200({ ...mockCoupons(), items: [], total: 0 })));

	When("쿠폰 목록에 진입합니다");
	await page.goto("/coupons");

	Then("빈 목록 안내와 초기화 버튼이 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("조건에 맞는 쿠폰이 없습니다.");
	await expect(page.getByRole("button", { name: "초기화" })).toBeVisible();
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상태 변경 409의 보류된 테스트
//
// @constraint  409 응답은 BE에서 확정한 spec으로 생성합니다.
// @temporary   Plan 3단계의 연동이 완료되면, fixme를 해제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
test.fixme("[CPL-022] 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시됩니다", { tag: ["@mid", "@negative"] }, async ({ page }) => {
	Given("쿠폰 목록을 열었습니다");
	await page.goto("/coupons");
});
