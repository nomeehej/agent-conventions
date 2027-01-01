import assert from "node:assert/strict";
import {access, readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import {buildSkillPaths, isBuildableSkill, listSkillNames} from "../src/config.js";
import {maxSkillBodyChars, parseEntrypointCompanions} from "../src/layers.js";
import {readSkillRuleFileNames} from "../src/parser.js";
import {readSkillDocument} from "../src/parser.js";
import {toCanonicalRoutingRuleIds} from "../src/routing.js";
import type {LoadedSkillDocument} from "../src/types.js";
import {
	assertMentions,
	assertRemovedApparatusStaysGone,
	assertRouterProtocol,
	assertRouterShape,
	blockContaining,
	extractSection,
	isNegated,
	splitFrontmatter,
} from "./helpers/router-contract.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 스킬 문서의 조회
//
// @desc  빌드할 수 있는 모든 스킬의 문서를 스킬 이름의 순서로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readProgressiveDocuments = async (): Promise<LoadedSkillDocument[]> => {
	const documents: LoadedSkillDocument[] = [];

	for (const skillName of await listSkillNames()) {
		if (await isBuildableSkill(skillName)) documents.push(await readSkillDocument(buildSkillPaths(skillName)));
	}

	return documents;
};

test("every generated index lists exactly the local rules in canonical order with a contract each", async () => {
	for (const document of await readProgressiveDocuments()) {
		if (document.metadata.layered) continue;

		const skillPaths = buildSkillPaths(document.skillName);
		const index = await readFile(skillPaths.rulesIndexPath, "utf8");
		const entries = Array.from(index.matchAll(/^- [A-Z]\d+(?:-\d+)? \| ([^ |]+) \|/gm), (match) => match[1] ?? "");

		assert.deepEqual(
			entries,
			toCanonicalRoutingRuleIds(document),
			`${document.skillName}: index order must match the canonical rule order`,
		);
		assert.equal(entries.length, document.rules.length);

		for (const ruleId of entries) {
			await access(path.join(skillPaths.ruleContractsDir, `${ruleId}.md`));
		}
	}
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 상수
//
// layeredMentions  스킬마다 `SKILL.md`의 본문에 있어야 하는 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const layeredMentions: Record<string, string[]> = {
	blueprint: ["`rules/NN-MM-*.md`", "sample/"],
	comment: ["`rules/NN-MM-*.md`", "**상자**", "check.ts"],
	css: ["`convention-comment`", "`rules/NN-MM-*.md`", "**소유자**"],
	figma: ["`rules/NN-MM-*.md`", "**라이브러리 파일**"],
	react: ["`convention-typescript`", "`rules/NN-MM-*.md`", "**소유자**"],
	server: ["`convention-typescript`", "`rules/NN-MM-*.md`", "**모듈**"],
	storybook: ["`convention-typescript`", "`rules/NN-MM-*.md`"],
	testing: ["`convention-typescript`", "`rules/NN-MM-*.md`", "**층**"],
	typescript: ["`convention-comment`", "`rules/NN-MM-*.md`", "**소유자**"],
};

for (const [skillName, mentions] of Object.entries(layeredMentions)) {
	test(`${skillName} SKILL.md lists every rule, with the checked rules last, within the size that survives compaction`, async () => {
		const skillPaths = buildSkillPaths(skillName);
		const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
		const {body} = splitFrontmatter(source);
		const fileNames = await readSkillRuleFileNames(skillPaths);
		const listed = [...body.matchAll(/^\*\*(\d+)\.(\d+)\*\* /gm)].map(([, section = "", order = ""]) => `${section}.${order}`);
		const numbers = fileNames.map((fileName) => fileName.split("-", 2).map(Number).join("."));
		const checkedStart = body.indexOf("## 검사가 보는 규칙");
		const judgedEnd = checkedStart === -1 ? body.indexOf("<!-- rules:end -->") : checkedStart;

		assert.deepEqual([...listed].sort(), [...numbers].sort());
		assert.ok(body.indexOf("## 마무리 확인") < body.indexOf("## 판단하는 규칙"));
		assert.ok(body.indexOf("## 판단하는 규칙") < judgedEnd);
		assert.ok(judgedEnd <= maxSkillBodyChars, `${judgedEnd} characters before the checked rules`);
		assert.equal(body.slice(0, judgedEnd).includes("\n검사: "), false);
		assertMentions(body, mentions, `${skillName} SKILL.md`);
	});
}

test("Storybook SKILL.md always opens TypeScript and no other skill", async () => {
	const source = await readFile(buildSkillPaths("storybook").skillEntrypointPath, "utf8");

	assert.deepEqual(parseEntrypointCompanions(source), ["typescript"]);
});

test("React SKILL.md opens CSS only when a class or a style changes", async () => {
	const source = await readFile(buildSkillPaths("react").skillEntrypointPath, "utf8");

	assert.deepEqual(parseEntrypointCompanions(source), ["typescript"]);
	assertMentions(splitFrontmatter(source).body, ["바뀔 때만 convention-css"], "react SKILL.md");
});
