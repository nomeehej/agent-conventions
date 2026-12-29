import {mkdir} from "node:fs/promises";
import path from "node:path";

import {parseDependencyDeclaration} from "./dependencies.js";
import {readGeneratedDirectoryFileNames, replaceGeneratedFiles} from "./generated-files.js";
import {readResolvedSkillDocuments} from "./parser.js";
import {generateRuleContractMarkdown, generateRulesIndexMarkdown, toRuleId} from "./routing.js";
import type {SkillPaths} from "./types.js";

export const buildSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const documents = await readResolvedSkillDocuments(skillPaths);
	const rootDocument = documents.find((document) => document.skillName === skillPaths.skillName);
	if (!rootDocument) throw new Error(`Failed to resolve root skill document for "${skillPaths.skillName}".`);

	const dependencies = parseDependencyDeclaration(rootDocument.skillName, rootDocument.metadata);
	const rulesIndexMarkdown = generateRulesIndexMarkdown(rootDocument, dependencies.companions);

	// 파일명은 번호를 뺀 stable ID입니다. 규칙의 번호가 바뀌어도 참조가 끊기지 않습니다.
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
