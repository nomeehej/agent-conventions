// src/command/export-orders.e2e.test.ts
import { spawnSync } from "node:child_process";

import { expect, test } from "vitest";

import { Then, When } from "@test/_fixture/scenario";

// [!code ++]
test("잘못된 달의 내보내기는 형식 안내를 적고 종료 코드 1로 끝납니다", () => {
	When("잘못된 달로 명령을 실행합니다");
	const result = spawnSync("node", ["dist/export-orders.js", "--month=2026-13"], { encoding: "utf8" });

	Then("형식 안내를 적고 종료 코드 1로 끝납니다");
	expect(result.status).toBe(1);
	expect(result.stderr).toBe("달은 2026-05처럼 적어 주십시오.\n");
});
