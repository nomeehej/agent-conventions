import assert from "node:assert/strict";
import {access, readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import {buildSkillPaths, isBuildableSkill, listSkillNames} from "../src/config.js";
import {maxSkillBodyChars} from "../src/layers.js";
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

test("TypeScript SKILL.md lists every rule, with the checked rules last, within the size that survives compaction", async () => {
	const skillPaths = buildSkillPaths("typescript");
	const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);
	const fileNames = await readSkillRuleFileNames(skillPaths);
	const listed = [...body.matchAll(/^\*\*(\d+)\.(\d+)\*\* /gm)].map(([, section = "", order = ""]) => `${section}.${order}`);
	const numbers = fileNames.map((fileName) => fileName.split("-", 2).map(Number).join("."));
	const checkedStart = body.indexOf("## 검사가 보는 규칙");

	assert.deepEqual([...listed].sort(), [...numbers].sort());
	assert.ok(body.indexOf("## 마무리 확인") < body.indexOf("## 판단하는 규칙"));
	assert.ok(body.indexOf("## 판단하는 규칙") < checkedStart);
	assert.ok(checkedStart <= maxSkillBodyChars, `${checkedStart} characters before the checked rules`);
	assert.equal(body.includes("검사: ") && body.slice(0, checkedStart).includes("\n검사: "), false);
	assertMentions(body, ["`convention-comment`", "`rules/NN-MM-*.md`", "**소유자**"], "typescript SKILL.md");
});

test("Comment SKILL.md is a compact router at the lowest layer", async () => {
	const source = await readFile(buildSkillPaths("comment").skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);

	assertRouterShape(source, "convention-comment");
	assertRouterProtocol(body);
	assertRemovedApparatusStaysGone(body);

	assertMentions(extractSection(body, 1), ["companion"], "comment 1절");
});

test("React SKILL.md is a compact router with required TypeScript and conditional CSS", async () => {
	const source = await readFile(buildSkillPaths("react").skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);

	assertRouterShape(source, "convention-react");
	assertRouterProtocol(body);
	assertRemovedApparatusStaysGone(body);

	const reactScope = extractSection(body, 1);

	assertMentions(reactScope, ["`convention-typescript`", "`convention-css`", "class contract"], "react 1절");
	assert.match(reactScope, /(때|경우)만/, "react 1절: `convention-css` 조건부 경계가 없다");
	assert.equal(isNegated(blockContaining(reactScope, "`convention-css`")), true, "react 1절: css 미적용 조건이 없다");

	assertMentions(extractSection(body, 2), ["SKILL.md", "RULES_INDEX.md"], "react 2절");
});

test("CSS SKILL.md is a compact router with companion boundaries", async () => {
	const source = await readFile(buildSkillPaths("css").skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);

	assertRouterShape(source, "convention-css");
	assertRouterProtocol(body);
	assertRemovedApparatusStaysGone(body);

	const cssScope = extractSection(body, 1);

	assertMentions(cssScope, ["`convention-react`", "`convention-typescript`", "`convention-comment`", "순수 CSS"], "css 1절");
	assert.equal(isNegated(blockContaining(cssScope, "순수 CSS")), true, "css 1절: 순수 CSS 예외가 없다");
});
