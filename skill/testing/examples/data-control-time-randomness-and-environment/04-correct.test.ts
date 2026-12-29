// src/util/request/retry-request.test.ts
import { afterEach, expect, test, vi } from "vitest";

import { retryRequest } from "@/util/request/retry-request";

afterEach(() => {
	vi.useRealTimers();
});

test("첫 요청이 실패하면 3초 뒤에 다시 요청합니다", async () => {
	vi.useFakeTimers();
	const request = vi.fn().mockRejectedValueOnce(new Error("연결 실패")).mockResolvedValue("주문 목록");

	const response = retryRequest(request);
	// [!code ++]
	await vi.advanceTimersByTimeAsync(2999);
	expect(request).toHaveBeenCalledTimes(1);
	// [!code ++]
	await vi.advanceTimersByTimeAsync(1);

	expect(request).toHaveBeenCalledTimes(2);
	expect(await response).toBe("주문 목록");
});
