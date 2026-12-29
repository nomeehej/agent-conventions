import assert from "node:assert/strict";
import {readFile, readdir} from "node:fs/promises";
import test from "node:test";

import {buildSkillPaths, isBuildableSkill} from "../src/config.js";
import {readSkillDocument} from "../src/parser.js";
import {generateSiteFiles} from "../src/site.js";
import {assertRemovedApparatusStaysGone, assertRouterProtocol, assertRouterShape, splitFrontmatter} from "./helpers/router-contract.js";

test("Testing is discoverable with conditional framework companions and the shared router protocol", async () => {
	assert.equal(await isBuildableSkill("testing"), true);
	const skillPaths = buildSkillPaths("testing");
	const document = await readSkillDocument(skillPaths);
	const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);

	assertRouterShape(source, "convention-testing");
	assertRouterProtocol(body);
	assertRemovedApparatusStaysGone(body);
	assert.equal(document.metadata.companions?.find((companion) => companion.skill === "typescript")?.mode, "required");
	assert.equal(document.metadata.companions?.find((companion) => companion.skill === "react")?.mode, "conditional");
	assert.equal(document.metadata.companions?.find((companion) => companion.skill === "css")?.mode, "conditional");
	assert.equal(document.metadata.companions?.find((companion) => companion.skill === "server")?.mode, "conditional");
});

test("Testing renders under Coding with section links and real example assets", async () => {
	assert.equal(await isBuildableSkill("testing"), true);

	const files = await generateSiteFiles();
	const overview = files.find((file) => file.path === "testing.md");

	assert.ok(overview);
	assert.match(overview.content, /^group: Coding$/m);
	assert.match(overview.content, /testing\/01-scope\.md/);
	assert.match(overview.content, /testing\/08-verification\.md/);
	assert.ok(files.some((file) => file.path.startsWith("examples/testing/") && file.path.endsWith("-correct.test.ts")));
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// Testing 예제를 확인하는 기준
//
// commentStageExample   단계를 주석으로 나눈 것을 의도적으로 표시하는 Incorrect 예제입니다.
// repeatedStageExample  같은 단계를 반복한 것을 의도적으로 표시하는 Incorrect 예제입니다.
// caseTitle             한국어로 적은 테스트의 제목입니다. describe의 제목은 준비 조건의 이름이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const commentStageExample = "case-describe-one-observable-behavior/05-incorrect.test.ts";
const repeatedStageExample = "case-describe-one-observable-behavior/07-incorrect.test.ts";
const caseTitle = /(?:^\s*test(?:\.fixme)?|\))\((["`])(.*[가-힣].*?)\1, /gm;
const caseStart = /^(?=[ \t]*test(?:\(|\.each\(|\.skipIf\(|\.fixme\())/gm;

test("integration and E2E examples mark each stage once with Given, When and Then while the other layers stay unmarked", async () => {
	const examplesUrl = new URL("../skill/testing/examples/", import.meta.url);
	const paths = (await readdir(examplesUrl, {recursive: true})).filter((path) => /\.test\.tsx?$/.test(path));
	const order = ["Given", "When", "Then"];
	assert.ok(paths.includes(commentStageExample));
	assert.ok(paths.includes(repeatedStageExample));

	for (const path of paths) {
		const source = await readFile(new URL(path, examplesUrl), "utf8");
		const filePath = source.match(/^\/\/ (\S+\.(?:spec|test)\.tsx?)\n/)?.[1];
		assert.ok(filePath, `${path} must start with the path of the test file`);
		const caseSources = source.split(caseStart).slice(1);
		assert.ok(caseSources.length > 0, `${path} has no executable case`);

		const commentStages = [...source.matchAll(/^\s*\/\/ (GIVEN|WHEN|THEN)\b/gm)];

		if (path === commentStageExample) {
			assert.equal(commentStages.length, 3);
			continue;
		}

		assert.equal(commentStages.length, 0, `${path} must not mark stages with comments`);
		assert.ok(!source.includes("test.step("), `${path} must not divide a case with test.step`);

		const isMarkedLayer = /\.(?:integration|e2e)\.(?:spec|test)\.ts$/.test(filePath);
		for (const caseSource of caseSources) {
			const stages = [...caseSource.matchAll(/^\s*(Given|When|Then)\((["`])(.+)\2\);$/gm)];
			const indexes = stages.map((stage) => order.indexOf(stage[1] ?? ""));

			if (!isMarkedLayer) {
				assert.deepEqual(stages, [], `${path} is not an integration or E2E case and keeps no stages`);
				continue;
			}

			assert.equal(stages.at(-1)?.[1], "Then", `${path} must end every case with Then`);
			assert.ok(
				stages.every((stage) => stage[3]?.endsWith("니다")),
				`${path} must end every stage sentence in 합쇼체`,
			);
			assert.equal(
				indexes.every((index, position) => position === 0 || (indexes[position - 1] ?? 0) < index),
				path !== repeatedStageExample,
				`${path} must use each stage once and in order`,
			);
		}
	}
});

test("Korean test titles in every skill example end in 합쇼체", async () => {
	const skillsUrl = new URL("../skill/", import.meta.url);
	const paths = (await readdir(skillsUrl, {recursive: true})).filter((path) => /\/examples\/.*\.test\.tsx?$/.test(path));
	assert.ok(paths.length > 0);

	for (const path of paths) {
		const source = await readFile(new URL(path, skillsUrl), "utf8");

		const titles = [...source.matchAll(caseTitle)].map((match) => match[2]);

		for (const title of titles) {
			assert.ok(title?.endsWith("니다"), `${path} has the title "${title}"`);
		}
	}
});

test("Testing exposes suite selection, component tests and generated API composition as reader-facing rules", async () => {
	const document = await readSkillDocument(buildSkillPaths("testing"));

	const files = await generateSiteFiles();

	for (const id of [
		"scope-separate-test-level-from-suite-purpose",
		"network-compose-generated-contracts-through-owned-builders",
		"network-share-handlers-across-browser-and-node",
		"scope-state-why-a-case-needs-a-browser",
		"vitest-assert-only-what-a-simulated-dom-computes",
		"component-assert-the-state-each-action-reaches",
		"component-fail-on-accessibility-violations",
		"component-render-and-act-with-testing-library",
		"case-keep-cases-that-need-what-the-layer-starts",
		"case-judge-existing-cases-with-evidence",
		"case-provide-stage-functions-for-each-runner",
	]) {
		assert.ok(
			document.rules.some((rule) => rule.fileName.endsWith(`-${id}.md`)),
			`${id} is missing`,
		);
	}
	const overview = files.find((file) => file.path === "testing.md");
	const scope = files.find((file) => file.path === "testing/01-scope.md");
	assert.ok(overview);
	assert.ok(scope);
	assert.match(overview.content, /testing\/09-component\.md/);
	assert.match(scope.content, /smoke/);
	assert.match(scope.content, /sanity/);
	assert.ok(files.some((file) => file.path.startsWith("examples/testing/") && file.path.endsWith("-correct.test.tsx")));
});
