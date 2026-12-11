// test/1-coupon-list/1.1-coupon-list.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

import { createGetCouponsStatus200 } from "@/service/__kubb/mock/coupons/get-coupons";
import { getCouponsHandler } from "@/service/__kubb/msw/coupons/get-coupons-handler";
import { mockCoupons } from "@/service/mock/mock-coupons";

// [!code ++]
test("[CPL-012] 쿠폰이 없으면 안내와 초기화 버튼이 표시된다", { tag: ["@mid", "@negative"] }, async ({ mockApi, mount }) => {
	// GIVEN 빈 쿠폰 목록을 응답하는 서버
	mockApi.use(getCouponsHandler(createGetCouponsStatus200({ ...mockCoupons(), items: [], total: 0 })));

	// WHEN 쿠폰 목록 화면 story 진입
	const view = await mount("coupons/Default");

	// THEN [Loading, empty and errors]의 빈 값 행과 [Copy]의 빈 목록 문구 그대로
	await expect(view.getByRole("status")).toHaveText("조건에 맞는 쿠폰이 없습니다.");
	await expect(view.getByRole("button", { name: "초기화" })).toBeVisible();
});

// [!code ++]
test.fixme("[CPL-022] 상태 변경이 409면 목록을 다시 불러오고 그 행이 만료로 표시된다", { tag: ["@mid", "@negative"] }, async ({ mount }) => {
	// GIVEN Plan 3단계 연동 뒤 fixme 해제. 409 응답은 BE가 확정한 spec 위에서 작성
	await mount("coupons/Default");
});
