import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import {checkDiagrams, maxDiagramColumns} from "../src/check-diagrams.js";
import {buildSkillPaths, isBuildableSkill, listSkillNames} from "../src/config.js";
import {readSkillDocument} from "../src/parser.js";
import {parseRuleBody} from "../src/rule-body.js";
import type {LoadedSkillDocument} from "../src/types.js";

const expectedRuleCount = 318;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 스킬 문서의 조회
//
// @desc  빌드할 수 있는 모든 스킬의 문서를 스킬 이름의 순서로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readDocuments = async (): Promise<LoadedSkillDocument[]> => {
	const documents: LoadedSkillDocument[] = [];

	for (const skillName of await listSkillNames()) {
		if (!(await isBuildableSkill(skillName))) continue;

		documents.push(await readSkillDocument(buildSkillPaths(skillName)));
	}

	return documents;
};

test("parseRuleBody splits prose from Incorrect and Correct examples", () => {
	const body = [
		"# 이름 있는 핸들러",
		"",
		"핸들러는 명명해서 노출합니다.",
		"",
		"**Incorrect (로직을 JSX에 숨김):**",
		"",
		"```tsx",
		"<Button onClick={() => void run()} />",
		"```",
		"",
		"**Correct (핸들러로 노출):**",
		"",
		"```tsx",
		"const handleClick = () => {};",
		"```",
	].join("\n");

	const parsed = parseRuleBody(body);

	assert.deepEqual(parsed.prose, [{type: "line", text: "핸들러는 명명해서 노출합니다."}]);
	assert.equal(parsed.examples.length, 2);
	assert.deepEqual(parsed.examples[0], {
		kind: "incorrect",
		label: "로직을 JSX에 숨김",
		blocks: [{lang: "tsx", code: "<Button onClick={() => void run()} />"}],
	});
	assert.equal(parsed.examples[1]?.kind, "correct");
	assert.equal(parsed.examples[1]?.label, "핸들러로 노출");
});

test("parseRuleBody reads the pair number and leaves unnumbered examples without one", () => {
	const body = [
		"**Incorrect 2 (이름을 조립합니다):**",
		"",
		"```tsx",
		"const a = 1;",
		"```",
		"",
		"**Correct 2:**",
		"",
		"```tsx",
		"const b = 2;",
		"```",
		"",
		"**Correct (다른 대안):**",
		"",
		"```tsx",
		"const c = 3;",
		"```",
	].join("\n");

	const parsed = parseRuleBody(body);

	assert.deepEqual(
		parsed.examples.map((example) => [example.kind, example.pair, example.label]),
		[
			["incorrect", 2, "이름을 조립합니다"],
			["correct", 2, ""],
			["correct", undefined, "다른 대안"],
		],
	);
	assert.equal("pair" in (parsed.examples[2] ?? {}), false);
});

test("parseRuleBody keeps multiple blocks under one Correct label", () => {
	const body = ["**Correct:**", "", "```ts", "export const a = 1;", "```", "", "```tsx", "export const B = () => null;", "```"].join("\n");

	const parsed = parseRuleBody(body);

	assert.equal(parsed.examples.length, 1);
	assert.equal(parsed.examples[0]?.label, "");
	assert.deepEqual(
		parsed.examples[0]?.blocks.map((block) => block.lang),
		["ts", "tsx"],
	);
});

test("parseRuleBody keeps prose tables and fenced blocks that precede examples", () => {
	const body = ["| 레이어 | 책임 |", "| --- | --- |", "| ui | 순수 view |", "", "```txt", "tree", "```"].join("\n");

	const parsed = parseRuleBody(body);

	assert.equal(parsed.examples.length, 0);
	assert.deepEqual(parsed.prose.at(-1), {type: "code", lang: "txt", code: "tree"});
	assert.equal(parsed.prose.filter((node) => node.type === "line" && node.text.startsWith("|")).length, 3);
});

test("parseRuleBody handles every rule in the repository", async () => {
	let ruleCount = 0;
	let blockCount = 0;

	for (const document of await readDocuments()) {
		for (const rule of document.rules) {
			const parsed = parseRuleBody(rule.body);
			ruleCount += 1;
			blockCount += parsed.examples.reduce((total, example) => total + example.blocks.length, 0);

			assert.ok(parsed.examples.length > 0, `${document.skillName}/${rule.fileName} has no Incorrect/Correct example`);

			for (const example of parsed.examples) {
				assert.ok(example.blocks.length > 0, `${document.skillName}/${rule.fileName} ${example.kind} example has no code block`);
			}
		}
	}

	assert.equal(ruleCount, expectedRuleCount);
	assert.ok(blockCount > 300, `expected 300+ code blocks, found ${blockCount}`);
});

test("every example label is a 합쇼체 sentence", async () => {
	const offenders: string[] = [];
	let labelCount = 0;

	for (const document of await readDocuments()) {
		for (const rule of document.rules) {
			for (const example of parseRuleBody(rule.body).examples) {
				const label = example.label.trim();
				if (!label) continue;

				labelCount += 1;

				if (!label.endsWith("니다")) offenders.push(`${document.skillName}/${rule.fileName}: ${label}`);
			}
		}
	}

	assert.deepEqual(offenders, [], "합쇼체로 끝나지 않는 예시 라벨");

	assert.ok(labelCount > 380, `예시 라벨이 ${labelCount}개뿐이다. 검사가 대상을 못 찾고 있다`);
});

test("parseRuleBody keeps a Markdown example that holds its own fences in one block", () => {
	const markdown = ["## Flow", "", "```mermaid", "flowchart LR", "\ta --> b", "```"].join("\n");

	const parsed = parseRuleBody(["**Correct 1 (c):**", "", "````md", markdown, "````"].join("\n"));

	assert.equal(parsed.examples.length, 1);
	assert.deepEqual(parsed.examples[0]?.blocks, [{lang: "md", code: markdown}]);
});

test("the example lint config extends the tooling rules' own config and plugin files", async () => {
	const skillDir = buildSkillPaths("typescript").skillDir;
	const used = JSON.parse(await readFile(path.join(skillDir, "..", "examples.biome.json"), "utf8"));
	const exampleDir = "./typescript/examples/tooling-configure-biome-to-enforce-these-rules";

	assert.deepEqual(used.extends, [`${exampleDir}/01-correct.json`]);
	assert.deepEqual(used.plugins, [
		`${exampleDir}/02-correct-2.grit`,
		"./react/examples/tooling-enable-the-biome-react-domain/02-correct-4.grit",
	]);
	assert.equal(used.linter, undefined, "rules live only in the example file");
});

test("the example tsconfig skips exactly the fragments the example lint config skips", async () => {
	const skillDir = path.join(buildSkillPaths("typescript").skillDir, "..");
	const lint = JSON.parse(await readFile(path.join(skillDir, "examples.biome.json"), "utf8"));
	const typecheck = JSON.parse(await readFile(path.join(skillDir, "examples.tsconfig.json"), "utf8"));
	const skipped = lint.files.includes
		.filter((pattern: string) => pattern.startsWith("!"))
		.map((pattern: string) => pattern.replace("!**/", "*/examples/"));

	assert.deepEqual(typecheck.exclude, skipped);
});

test("the example stylelint config extends the css tooling rule's own config without redefining class rules", async () => {
	const skillDir = path.join(buildSkillPaths("css").skillDir, "..");
	const used = (await import(path.join(skillDir, "stylelint.config.ts"))) as {default: {extends: string[]; rules: Record<string, unknown>}};

	assert.deepEqual(used.default.extends, ["./css/examples/tooling-configure-stylelint-to-enforce-these-rules/01-correct.js"]);
	assert.deepEqual(Object.keys(used.default.rules).sort(), ["custom-property-pattern"]);
});

test("every mermaid fence renders as a character grid that fits the width limit", async () => {
	const reports = await checkDiagrams();

	assert.ok(reports.length > 0, "규칙에 mermaid 흐름도가 하나도 없다");

	for (const report of reports) {
		assert.equal(report.error, undefined, `${report.skill}/${report.ruleId} #${report.index + 1}: ${report.error}`);
		assert.ok(
			report.columns <= maxDiagramColumns,
			`${report.skill}/${report.ruleId} #${report.index + 1}: ${report.columns}칸 > ${maxDiagramColumns}칸`,
		);
	}
});
