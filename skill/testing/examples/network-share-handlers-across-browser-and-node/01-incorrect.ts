// src/service/msw/worker.ts
import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";

import { mock_unhandled_api_prefix } from "@/service/msw/_constant/mock";

// [!code error]
const browserHandlers = [http.get("*/api/orders", () => {
	return HttpResponse.json({ items: [], total: 0 });
})];

export const startMockWorker = async () => {
	return setupWorker(...browserHandlers).start({
		onUnhandledRequest: (request, print) => {
			if (new URL(request.url).pathname.startsWith("/api/")) {
				console.error(mock_unhandled_api_prefix, request.method, request.url);
				print.error();
			}
		},
	});
};
