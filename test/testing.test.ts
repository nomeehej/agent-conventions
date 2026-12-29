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

test("integration and E2E examples expose GIVEN, WHEN and THEN while unit and golden examples stay unmarked", async () => {
	// GIVEN 독자가 복사하는 실행 예제 전체
	const examplesUrl = new URL("../skill/testing/examples/", import.meta.url);
	const paths = (await readdir(examplesUrl, {recursive: true})).filter((path) => path.endsWith(".test.ts"));
	assert.ok(paths.length > 0);
	const order = ["GIVEN", "WHEN", "THEN"];

	for (const path of paths) {
		// WHEN 첫 줄 경로가 나타내는 층과 시나리오 구간의 수집
		const source = await readFile(new URL(path, examplesUrl), "utf8");
		const filePath = source.match(/^\/\/ (\S+\.(?:spec|test)\.ts)\n/)?.[1];
		assert.ok(filePath, `${path} must start with the path of the test file`);
		const caseSources = source.split(/^(?=[ \t]*test(?:\(|\.each\(|\.skipIf\())/gm).slice(1);
		const stepCases = caseSources.filter((caseSource) => caseSource.includes("test.step("));
		const markedCases = caseSources.filter((caseSource) => !caseSource.includes("test.step("));
		const phases = [...source.matchAll(/^\s*\/\/ (GIVEN|WHEN|THEN)\b/gm)].map((match) => match[1]);
		const markedPhases = [...markedCases.join("").matchAll(/^\s*\/\/ (GIVEN|WHEN|THEN)\b/gm)].map((match) => match[1]);

		// THEN unit과 골든 사례는 구간 표시 없음, integration과 E2E 사례는 THEN으로 끝나는 구간과 설명
		assert.ok(caseSources.length > 0, `${path} has no executable case`);
		if (!/\.(?:integration|e2e)\.(?:spec|test)\.ts$/.test(filePath)) {
			assert.deepEqual(phases, [], `${path} is a unit or golden case and keeps no GIVEN, WHEN, THEN blocks`);
			continue;
		}
		// 바퀴를 step으로 나눈 사례는 함께 쓰는 준비의 GIVEN만 둔다.
		for (const stepCase of stepCases) {
			const stepCasePhases = [...stepCase.matchAll(/^\s*\/\/ (GIVEN|WHEN|THEN)\b/gm)].map((match) => match[1]);
			assert.ok(
				stepCasePhases.every((phase) => phase === "GIVEN"),
				`${path} must keep only the shared GIVEN outside the steps of a case`,
			);
		}
		const cases = markedPhases
			.join(" ")
			.split(/(?<=THEN)\s*/)
			.filter(Boolean);
		assert.equal(cases.length, markedCases.length, `${path} must end every case with THEN`);
		for (const phasesOfCase of cases.map((text) => text.split(" "))) {
			const indexes = phasesOfCase.map((phase) => order.indexOf(phase));
			assert.equal(phasesOfCase.at(-1), "THEN", `${path} must end every case with THEN`);
			assert.ok(
				indexes.every((index, position) => position === 0 || indexes[position - 1] < index),
				`${path} must keep scenario order`,
			);
		}
		for (const phase of order) {
			const labels = phases.filter((label) => label === phase).length;
			const described = [...source.matchAll(new RegExp(`^\\s*// ${phase} \\S`, "gm"))];
			assert.equal(described.length, labels, `${path} must describe every ${phase} on the same line`);
		}
	}
});

test("Testing exposes suite selection, component tests and generated API composition as reader-facing rules", async () => {
	// GIVEN Testing 규칙과 사이트를 읽는 소비자
	const document = await readSkillDocument(buildSkillPaths("testing"));

	// WHEN 문서와 예제의 생성
	const files = await generateSiteFiles();

	// THEN 선별 기준, 컴포넌트 테스트, 생성 계약 조립의 탐색 경로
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
