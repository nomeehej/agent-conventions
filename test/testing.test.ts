import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import {buildSkillPaths, isBuildableSkill, listSkillNames, packagePaths} from "../src/config.js";
import {toRuleStem} from "../src/layers.js";
import {readSkillDocument, readSkillRuleFileNames} from "../src/parser.js";
import {listRuleExampleFiles} from "../src/rule-examples.js";
import {assertMentions, blockContaining, splitFrontmatter} from "./helpers/router-contract.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 예제 조회
//
// @desc  스킬의 규칙 파일에 있는 코드 블록 전부를 경로와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readExamples = async (skillName: string): Promise<{path: string; source: string}[]> => {
	if (!(await isBuildableSkill(skillName))) return [];

	const skillPaths = buildSkillPaths(skillName);
	const examples = await Promise.all(
		(await readSkillRuleFileNames(skillPaths)).map(async (fileName) => {
			const source = await readFile(path.join(skillPaths.rulesDir, fileName), "utf8");

			return listRuleExampleFiles(source, toRuleStem(fileName));
		}),
	);

	return examples.flat().map((example) => ({path: example.filePath, source: example.code}));
};

test("Testing always opens only TypeScript and opens React, CSS and server only on a change", async () => {
	assert.equal(await isBuildableSkill("testing"), true);
	const skillPaths = buildSkillPaths("testing");
	const document = await readSkillDocument(skillPaths);
	const {frontmatter, body} = splitFrontmatter(await readFile(skillPaths.skillEntrypointPath, "utf8"));

	assert.match(frontmatter, /^name: convention-testing$/m);
	assert.match(frontmatter, /^description: Use when /m);
	assert.deepEqual(document.companions, ["typescript"]);

	for (const conditional of ["convention-react", "convention-css", "convention-server"]) {
		assertMentions(blockContaining(body, conditional), [`바꿀 때만 ${conditional}`], "testing companions");
	}
	assertMentions(body, ["컨벤션을 지켰다는 근거가 아닙니다"], "testing SKILL.md");
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// Testing 예제를 확인하는 기준
//
// commentStageExample   단계를 주석으로 나눈 것을 의도적으로 표시하는 Incorrect 예제입니다.
// repeatedStageExample  같은 단계를 반복한 것을 의도적으로 표시하는 Incorrect 예제입니다.
// caseTitle             한국어로 적은 테스트의 제목입니다. describe의 제목은 준비 조건의 이름이므로 제외합니다.
//
// @constraint  경로 줄이 없는 블록은 이름에 `.test`, `.spec`이 붙지 않으므로, 사례가 있는 블록도 함께 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const commentStageExample = "02-01/05-incorrect.spec.ts";
const repeatedStageExample = "02-01/07-incorrect.spec.ts";
const caseTitle = /(?:^\s*test(?:\.fixme)?|\))\((["`])(.*[가-힣].*?)\1, /gm;
const caseStart = /^(?=[ \t]*test(?:\(|\.each\(|\.skipIf\(|\.fixme\())/gm;

test("integration and E2E examples mark each stage once with Given, When and Then while the other layers stay unmarked", async () => {
	const examples = (await readExamples("testing")).filter(
		(example) => /\.(?:test|spec)\.tsx?$/.test(example.path) || (/\.tsx?$/.test(example.path) && example.source.search(caseStart) !== -1),
	);
	const paths = examples.map((example) => example.path);
	const order = ["Given", "When", "Then"];
	assert.ok(paths.includes(commentStageExample));
	assert.ok(paths.includes(repeatedStageExample));

	for (const example of examples) {
		const filePath = example.source.match(/^\/\/ (\S+\.(?:spec|test)\.tsx?)\n/)?.[1];
		assert.ok(filePath, `${example.path} must start with the path of the test file`);
		const caseSources = example.source.split(caseStart).slice(1);
		assert.ok(caseSources.length > 0, `${example.path} has no executable case`);

		const commentStages = [...example.source.matchAll(/^\s*\/\/ (GIVEN|WHEN|THEN)\b/gm)];

		if (example.path === commentStageExample) {
			assert.equal(commentStages.length, 3);
			continue;
		}

		assert.equal(commentStages.length, 0, `${example.path} must not mark stages with comments`);
		assert.ok(!example.source.includes("test.step("), `${example.path} must not divide a case with test.step`);

		const isMarkedLayer = /\.(?:integration|e2e)\.(?:spec|test)\.ts$/.test(filePath);
		for (const caseSource of caseSources) {
			const stages = [...caseSource.matchAll(/^\s*(Given|When|Then)\((["`])(.+)\2\);$/gm)];
			const indexes = stages.map((stage) => order.indexOf(stage[1] ?? ""));

			if (!isMarkedLayer) {
				assert.deepEqual(stages, [], `${example.path} is not an integration or E2E case and keeps no stages`);
				continue;
			}

			assert.equal(stages.at(-1)?.[1], "Then", `${example.path} must end every case with Then`);
			assert.ok(
				stages.every((stage) => stage[3]?.endsWith("니다")),
				`${example.path} must end every stage sentence in 합쇼체`,
			);
			assert.equal(
				indexes.every((index, position) => position === 0 || (indexes[position - 1] ?? 0) < index),
				example.path !== repeatedStageExample,
				`${example.path} must use each stage once and in order`,
			);
		}
	}
});

test("Korean test titles in every skill example end in 합쇼체", async () => {
	const skillNames = await listSkillNames(packagePaths.skillRootDir);
	const examples = (await Promise.all(skillNames.map(readExamples))).flat();
	assert.ok(examples.length > 0);

	for (const example of examples) {
		const titles = [...example.source.matchAll(caseTitle)].map((match) => match[2]);

		for (const title of titles) {
			assert.ok(title?.endsWith("니다"), `${example.path} has the title "${title}"`);
		}
	}
});

test("Testing exposes suite selection, component tests and generated API composition as reader-facing rules", async () => {
	const document = await readSkillDocument(buildSkillPaths("testing"));

	for (const title of [
		"테스트 층과 smoke, sanity 선별 목적의 구분",
		"생성 계약 위의 도메인 builder와 endpoint handler 조립",
		"브라우저와 Node의 공유 handler 목록 연결",
		"브라우저 사례에 까닭 태그를 남기는 기준",
		"흉내 낸 DOM에서 단언할 결과의 기준",
		"조작과 같은 사례에 두는 부품 상태 단언",
		"접근성 위반을 실패로 처리하는 부품 테스트",
		"부품 테스트의 렌더와 조작 도구, 사례 사이의 정리",
		"층마다 남기는 사례와 남기지 않는 사례의 기준",
		"기존 사례의 네 판정과 지우기 전에 적는 증거",
		"Given, When, Then 함수를 내보내는 러너별 지원 파일",
	]) {
		assert.ok(
			document.rules.some((rule) => rule.title === title),
			`"${title}" is missing`,
		);
	}
});
