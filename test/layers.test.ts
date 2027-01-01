import assert from "node:assert/strict";
import {mkdir, mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";

import {buildSkillPaths} from "../src/config.js";
import {assertRuleLayers, listUnknownRuleNumbers, parseEntrypointCompanions, parseRuleGist, renderSkillEntrypoint} from "../src/layers.js";
import {listRuleExampleFiles} from "../src/rule-examples.js";
import type {LoadedSkillDocument, SkillRule} from "../src/types.js";
import {validateSkill} from "../src/validate.js";

const body = [
	"# 표본",
	"",
	"요지 첫 문장입니다.",
	"둘째 문장입니다.",
	"",
	"```ts",
	"const value = 1;",
	"```",
	"",
	"**Correct (바른 예입니다):**",
	"",
	"```ts",
	"// src/fixture.test.ts",
	"const other = 2;",
	"```",
].join("\n");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 층을 확인할 규칙
//
// @desc  층의 항목만 다른 규칙 하나를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildRule = (keys: Partial<SkillRule>): SkillRule => ({
	fileName: "01-02-naming-fixture.md",
	prefix: "naming",
	title: "Fixture",
	titleKo: "표본",
	impact: "",
	tags: [],
	requiresSelected: [],
	requiredOnCompletion: false,
	reviewWith: [],
	body,
	source: body,
	...keys,
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 층을 확인할 문서
//
// @desc  규칙 하나를 가진 문서를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildDocument = (keys: Partial<SkillRule>, layered: boolean = true): LoadedSkillDocument => ({
	skillName: "fixture",
	metadata: {title: "Fixture", version: "", organization: "", abstract: "", layered},
	sections: [],
	rules: [buildRule(keys)],
});

test("the gist is the first paragraph under the title and the code block right below it", () => {
	assert.deepEqual(parseRuleGist(body), {
		lines: ["요지 첫 문장입니다.", "둘째 문장입니다."],
		example: {lang: "ts", code: "const value = 1;"},
	});
	assert.deepEqual(parseRuleGist("# 표본\n\n요지입니다.\n\n## 기준\n\n```ts\nconst value = 1;\n```"), {lines: ["요지입니다."]});
});

test("a layered skill accepts a complete rule of each layer", () => {
	const complete: Partial<SkillRule>[] = [
		{layer: "full", readWhen: "표를 볼 때"},
		{layer: "brief"},
		{layer: "brief", checkedBy: "Biome"},
		{layer: "check", checkedBy: "Biome"},
	];

	for (const keys of complete) {
		assert.doesNotThrow(() => assertRuleLayers(buildDocument(keys)), JSON.stringify(keys));
	}
});

test("a layered skill rejects a rule without its layer or its gist, or with a routing key", () => {
	const broken: [Partial<SkillRule>, RegExp][] = [
		[{}, /"layer" is missing/],
		[{layer: "short"}, /must be one of check, brief, full/],
		[{layer: "full"}, /needs "readWhen"/],
		[{layer: "brief", readWhen: "표를 볼 때"}, /only layer "full" takes "readWhen"/],
		[{layer: "check"}, /layer "check" needs "checkedBy"/],
		[{layer: "brief", titleKo: ""}, /title is missing/],
		[{layer: "brief", body: "# 표본\n\n## 기준"}, /first paragraph under the title is missing/],
		[{layer: "brief", body: "# 표본\n\n하나입니다. 둘입니다. 셋입니다. 넷입니다."}, /4 sentences, more than 3/],
		[{layer: "brief", impact: "HIGH", reviewWith: ["naming-other"]}, /takes no impact, reviewWith/],
	];

	for (const [keys, message] of broken) {
		assert.throws(() => assertRuleLayers(buildDocument(keys)), message);
	}
});

test("a skill that is not layered rejects layer keys", () => {
	assert.doesNotThrow(() => assertRuleLayers(buildDocument({}, false)));
	assert.throws(() => assertRuleLayers(buildDocument({layer: "full"}, false)), /need the rule list markers/);
});

test("the entrypoint list replaces only the text between the markers and ends with the fully checked rules", () => {
	const source = "앞\n\n<!-- rules:start -->\n옛 목록\n<!-- rules:end -->\n\n뒤\n";
	const rules = [
		buildRule({fileName: "01-01-a.md", layer: "check", checkedBy: "Biome"}),
		buildRule({fileName: "01-02-b.md", layer: "brief", checkedBy: "Biome"}),
		buildRule({fileName: "01-03-c.md", layer: "full", readWhen: "표를 볼 때"}),
	];
	const rendered = renderSkillEntrypoint(source, rules);
	const positions = ["**1.3** ", "## 검사가 보는 규칙", "**1.2** ", "**1.1** "].map((text) => rendered.indexOf(text));

	assert.ok(rendered.startsWith("앞\n\n<!-- rules:start -->") && rendered.endsWith("<!-- rules:end -->\n\n뒤\n"));
	assert.equal(rendered.includes("옛 목록"), false);
	assert.deepEqual(
		[...positions].sort((left, right) => left - right),
		positions,
	);
	assert.match(rendered, /둘째 문장입니다\.\n원문: 표를 볼 때/);
	assert.match(rendered, /\*\*1\.1\*\* 요지 첫 문장입니다\.\n검사: Biome\n/);
	assert.equal(renderSkillEntrypoint(rendered, rules), rendered);
});

test("the entrypoint list has no checked section when no rule is checked", () => {
	const source = "<!-- rules:start -->\n<!-- rules:end -->\n";
	const rules = [
		buildRule({fileName: "01-01-a.md", layer: "brief"}),
		buildRule({fileName: "01-02-b.md", layer: "full", readWhen: "표를 볼 때"}),
	];
	const rendered = renderSkillEntrypoint(source, rules);

	assert.equal(rendered.includes("## 검사가 보는 규칙"), false);
	assert.equal(rendered.includes("`검사:`"), false);
	assert.match(rendered, /원문: 표를 볼 때\n\n```ts\nconst value = 1;\n```\n\n<!-- rules:end -->/);
});

test("a number in prose must be a rule, and code, links and versions are not numbers", () => {
	const source =
		"3.8을 따르고 comment 4.1을 봅니다. 없는 9.9와 comment 7.7, `comment` 6.6.\n`1.5px`와 [문서](https://x.dev/2.3) v4.2.1\n```ts\n8.8\n```";
	const unknown = listUnknownRuleNumbers({
		source,
		skillName: "typescript",
		skillNames: new Set(["comment", "typescript"]),
		knownNumbers: new Set(["typescript 3.8", "comment 4.1"]),
	});

	assert.deepEqual(unknown, ["typescript 9.9", "comment 7.7", "comment 6.6"]);
});

test("the companions of a layered skill are the skills its companion section names", () => {
	const source = "## 함께 여는 스킬\n\n`convention-comment`를 켭니다.\n\n## 마무리 확인\n\n`convention-css`는 다른 절입니다.\n";

	assert.deepEqual(parseEntrypointCompanions(source), ["comment"]);
});

test("the code block under the gist may be a style, query, data or markup block", () => {
	for (const lang of ["css", "sql", "json", "html"]) {
		const source = `# 표본\n\n요지입니다.\n\n\`\`\`${lang}\nfixture\n\`\`\`\n`;

		assert.deepEqual(parseRuleGist(source).example, {lang, code: "fixture"});
		assert.deepEqual(listRuleExampleFiles(source, "naming-fixture"), [
			{filePath: `naming-fixture/00-correct.${lang}`, code: "fixture\n", line: 6},
		]);
	}

	const diagram = "# 표본\n\n요지입니다.\n\n```mermaid\nflowchart LR\n```\n";

	assert.equal(parseRuleGist(diagram).example, undefined);
	assert.deepEqual(listRuleExampleFiles(diagram, "naming-fixture"), []);
});

test("code blocks are numbered by example, and the one under the gist is the correct example 00", () => {
	assert.deepEqual(
		listRuleExampleFiles(body, "naming-fixture").map((example) => [example.filePath, example.line]),
		[
			["naming-fixture/00-correct.ts", 7],
			["naming-fixture/01-correct.test.ts", 13],
		],
	);
});

test("validate rejects a list over the size that survives compaction also when no rule is checked", async () => {
	const root = await mkdtemp(path.join(tmpdir(), "agent-conventions-size-"));
	const skillDir = path.join(root, "fixture");
	const front = "---\nname: convention-fixture\ndescription: Use when testing.\n---\n\n# Fixture\n\n";

	await mkdir(path.join(skillDir, "rules"), {recursive: true});
	await writeFile(path.join(skillDir, "SKILL.md"), `${front}${"가".repeat(7100)}\n\n<!-- rules:start -->\n<!-- rules:end -->\n`);
	await writeFile(path.join(skillDir, "rules", "01-01-naming-fixture.md"), `---\nlayer: brief\n---\n\n${body}\n`);

	try {
		await assert.rejects(() => validateSkill(buildSkillPaths("fixture", root)), /over 7000/);
	} finally {
		await rm(root, {recursive: true, force: true});
	}
});
