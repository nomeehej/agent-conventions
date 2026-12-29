import {mkdir} from "node:fs/promises";
import path from "node:path";

import {parseDependencyDeclaration} from "./dependencies.js";
import {readGeneratedDirectoryFileNames, replaceGeneratedFiles} from "./generated-files.js";
import {readResolvedSkillDocuments} from "./parser.js";
import {generateRuleContractMarkdown, generateRulesIndexMarkdown, toRuleId} from "./routing.js";
import type {SkillPaths} from "./types.js";

// ----------------------------------------------------------------------------------------
// `RULES_INDEX.md`와 규칙별 `contracts` 파일 생성
//
// companion 해석은 선언 오류를 build에서 잡으려고 그대로 돌립니다.
// ----------------------------------------------------------------------------------------
export const buildSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const documents = await readResolvedSkillDocuments(skillPaths);
	const rootDocument = documents.find((document) => document.skillName === skillPaths.skillName);

	if (!rootDocument) {
		throw new Error(`Failed to resolve root skill document for "${skillPaths.skillName}".`);
	}

	const dependencies = parseDependencyDeclaration(rootDocument.skillName, rootDocument.metadata);
	const rulesIndexMarkdown = generateRulesIndexMarkdown(rootDocument, dependencies.companions);

	// contract 파일명은 번호 접두사 없는 stable ID 기준이라 규칙 파일 번호가 바뀌어도 참조가
	// 유지됩니다.
	const contractMarkdownByFileName = new Map<string, string>(
		rootDocument.rules.map((rule) => [`${toRuleId(rule)}.md`, generateRuleContractMarkdown(rule)]),
	);

	// 지워진 규칙의 옛 contract는 content 없이 넘겨 함께 지웁니다.
	const existingContractFileNames = await readGeneratedDirectoryFileNames(skillPaths.ruleContractsDir);
	const contractFileNames = Array.from(new Set([...existingContractFileNames, ...contractMarkdownByFileName.keys()])).sort((left, right) =>
		left.localeCompare(right, "en-US"),
	);

	await mkdir(skillPaths.ruleContractsDir, {recursive: true});
	await replaceGeneratedFiles([
		{targetPath: skillPaths.rulesIndexPath, content: rulesIndexMarkdown},
		...contractFileNames.map((fileName) => ({
			targetPath: path.join(skillPaths.ruleContractsDir, fileName),
			...(contractMarkdownByFileName.has(fileName) ? {content: contractMarkdownByFileName.get(fileName)} : {}),
		})),
	]);

	console.log(`Wrote ${path.relative(skillPaths.skillDir, skillPaths.rulesIndexPath)}`);
	console.log(`Wrote contracts (${contractMarkdownByFileName.size})`);
};
