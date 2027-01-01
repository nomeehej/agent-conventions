import {mkdir, readFile} from "node:fs/promises";
import path from "node:path";

import {parseDependencyDeclaration} from "./dependencies.js";
import {readGeneratedDirectoryFileNames, replaceGeneratedFiles} from "./generated-files.js";
import {renderSkillEntrypoint} from "./layers.js";
import {readResolvedSkillDocuments} from "./parser.js";
import {generateRuleContractMarkdown, generateRulesIndexMarkdown, toRuleId} from "./routing.js";
import type {SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 생성물 작성
//
// @desc        현재 규칙으로 `RULES_INDEX.md`와 규칙별 contract를 작성하며, 삭제된 규칙의 contract는 함께 삭제합니다.
// @constraint  규칙의 번호가 바뀌어도 참조가 유지되도록, contract의 파일명에는 번호를 제외한 stable ID를 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const documents = await readResolvedSkillDocuments(skillPaths);
	const rootDocument = documents.find((document) => document.skillName === skillPaths.skillName);
	if (!rootDocument) throw new Error(`Failed to resolve root skill document for "${skillPaths.skillName}".`);
	if (rootDocument.metadata.layered) {
		const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
		const content = renderSkillEntrypoint(source, rootDocument.rules);

		await replaceGeneratedFiles([{targetPath: skillPaths.skillEntrypointPath, content}]);
		console.log(`Wrote ${path.relative(skillPaths.skillDir, skillPaths.skillEntrypointPath)}`);
		return;
	}

	const dependencies = parseDependencyDeclaration(rootDocument.skillName, rootDocument.metadata);
	const rulesIndexMarkdown = generateRulesIndexMarkdown(rootDocument, dependencies.companions);

	const contractMarkdownByFileName = new Map<string, string>(
		rootDocument.rules.map((rule) => [`${toRuleId(rule)}.md`, generateRuleContractMarkdown(rule)]),
	);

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
