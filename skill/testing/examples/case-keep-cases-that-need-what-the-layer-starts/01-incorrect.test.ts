// src/command/export-orders.e2e.test.ts
import { spawnSync } from "node:child_process";

import { expect, test } from "vitest";

// [!code error]
test.each(["2026-00", "2026-13", "202605", ""])("달 '%s'의 내보내기를 거절한다", (month) => {
	// WHEN 잘못된 달로 명령 실행
	const result = spawnSync("node", ["dist/export-orders.js", `--month=${month}`], { encoding: "utf8" });

	// THEN 종료 코드 1과 형식 안내
	expect(result.status).toBe(1);
	expect(result.stderr).toBe("달은 2026-05처럼 적어 주십시오.\n");
});
