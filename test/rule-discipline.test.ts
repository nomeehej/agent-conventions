import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

import {assertRuleDiscipline} from "../src/rule-discipline.js";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 하나의 위반 문구
//
// @desc  제목과 본문이 전달된 값인 규칙 하나를 확인하며, 위반이 없는 경우 빈 문자열을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const disciplineMessage = (body: string, title: string = "상태 관찰"): string => {
	const rule = {fileName: "01-01-state-observe.md", prefix: "state", title, body, layer: "brief"};

	try {
		assertRuleDiscipline({skillName: "fixture", companions: [], rules: [rule]});
		return "";
	} catch (error) {
		return error instanceof Error ? error.message : String(error);
	}
};

test("rule discipline requires numbered example pairs to match one Incorrect with one Correct of the same shape", () => {
	const pairBody = (correctMarker: string, correctLang = "ts"): string =>
		[
			"# 상태 관찰",
			"",
			"Pick the tool by its source of truth.",
			"",
			"**Incorrect 1 (local copy):**",
			"",
			"```ts",
			"const bad = true;",
			"```",
			"",
			`**${correctMarker}:**`,
			"",
			`\`\`\`${correctLang}`,
			"const good = true;",
			"```",
		].join("\n");
	assert.doesNotMatch(disciplineMessage(pairBody("Correct 1 (query)")), /짝 번호 1/);
	assert.match(disciplineMessage(pairBody("Correct (query)")), /짝 번호 1는 Incorrect 와 Correct 가 하나씩 있어야 한다/);
	assert.match(disciplineMessage(pairBody("Correct 1 (query)", "tsx")), /짝 번호 1의 1번째 블록 언어가 다르다\(ts:tsx\)/);
});

test("rule discipline refuses each verb that the naming rule forbids, and allows make only in a fixture or a mock", async () => {
	const namingRule = await readFile(
		path.join(packageDir, "skill/typescript/rules/03-09-functions-name-functions-by-what-comes-out.md"),
		"utf8",
	);
	const forbiddenRows = namingRule.split("| 쓰지 않는 동사 | 대신 쓰는 동사 |\n| --- | --- |\n")[1].split("\n\n")[0].split("\n");
	const forbiddenVerbs = forbiddenRows.flatMap((row) => [...row.split("|")[1].matchAll(/`([a-z]+)`/g)].map((match) => match[1]));
	const verbMessage = (filePath: string, name: string): string =>
		disciplineMessage(
			[
				"# 상태 관찰",
				"",
				"**Incorrect 1 (사본을 둡니다):**",
				"",
				"```ts",
				"const bad = true;",
				"```",
				"",
				"**Correct 1 (쿼리를 읽습니다):**",
				"",
				"```ts",
				`// ${filePath}`,
				`export const ${name} = () => rows;`,
				"```",
			].join("\n"),
		);

	assert.equal(forbiddenVerbs.length, 21);

	for (const verb of forbiddenVerbs) {
		assert.match(verbMessage("src/order/orders.ts", `${verb}Orders`), new RegExp(`"${verb}"는 첫 동사로 쓰지 않는다`));
	}

	assert.doesNotMatch(verbMessage("test/_fixture/make-orders.ts", "makeOrders"), /첫 동사/);
	assert.doesNotMatch(verbMessage("src/service/mock/make-orders.ts", "makeOrders"), /첫 동사/);
	assert.match(verbMessage("test/_fixture/map-orders.ts", "mapOrders"), /첫 동사/);
	assert.doesNotMatch(verbMessage("src/order/orders.ts", "calculateOrders"), /첫 동사/);
});

test("rule discipline blocks the countable sentence faults of CONTRIBUTING 3.3 outside code", () => {
	const proseMessage = (prose: string, label = "사본을 둡니다", title = "상태 관찰"): string =>
		disciplineMessage(
			[
				"# 상태 관찰",
				"",
				prose,
				"",
				`**Incorrect 1 (${label}):**`,
				"",
				"```ts",
				"const bad = true;",
				"```",
				"",
				"**Correct 1 (쿼리를 읽습니다):**",
				"",
				"```ts",
				"const good = true;",
				"```",
			].join("\n"),
			title,
		);

	assert.match(proseMessage("상태·결과를 함께 씁니다."), /가운뎃점은 쓰지 않는다/);
	assert.match(proseMessage("값이 화면에 보여집니다."), /이중 피동은 쓰지 않는다/);
	assert.match(proseMessage("상태 및 결과를 씁니다."), /"및" 대신/);
	assert.match(proseMessage("`a` 및 `b`를 씁니다."), /"및" 대신/);
	assert.match(proseMessage("값 — 이유를 씁니다."), /줄표는 쓰지 않는다/);
	assert.match(proseMessage("본문은 맞습니다.", "상태·결과를 둡니다"), /가운뎃점은 쓰지 않는다/);
	assert.match(proseMessage("본문은 맞습니다.", "사본을 둡니다", "상태가 보여집니다."), /이중 피동은 쓰지 않는다/);
	assert.match(proseMessage("기준은 이 표로 함."), /개조식 끝맺음/);
	assert.match(proseMessage("값을 고르는 기준입니다."), /"선택하다"를 쓴다/);
	assert.match(proseMessage("값 하나를 고릅니다."), /"선택하다"를 쓴다/);
	assert.match(proseMessage("기준을 문서에 적음."), /개조식 끝맺음/);
	assert.match(proseMessage("규약이 두 곳에서 다르게 늙습니다."), /생물의 동작/);
	assert.match(proseMessage("질의가 사는 문서를 가리킵니다."), /생물의 동작/);
	assert.doesNotMatch(proseMessage("검사는 값이 모자라는 경우를 막습니다."), /생물의 동작/);
	assert.doesNotMatch(proseMessage("`a·b`와 `고르기` 이름은 코드 글자라 그대로 둡니다."), /쓰지 않는다|대신|끝맺음/);
	assert.doesNotMatch(
		proseMessage("간격을 고르게 맞추는 표는 다음.\n\n| 칸 | 값 |\n| --- | --- |\n| — | 없음 |"),
		/쓰지 않는다|대신|끝맺음/,
	);
});
