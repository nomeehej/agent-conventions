import path from "node:path";

import {buildSkillPaths, isBuildableSkill} from "./config.js";
import {parseDependencyDeclaration} from "./dependencies.js";
import {readGeneratedDirectoryFileNames, readGeneratedRegularFile} from "./generated-files.js";
import {renderSkillEntrypoint} from "./layers.js";
import {readSkillDocument} from "./parser.js";
import {assertProgressiveSkillEntrypoint} from "./progressive.js";
import {generateRuleContractMarkdown, generateRulesIndexMarkdown, toRuleId} from "./routing.js";
import type {LoadedSkillDocument, SkillCompanion, SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion을 포함한 생성물 확인
//
// @desc  생성물이 현재 규칙으로 만든 결과와 다른 경우 오류를 발생시키며, companion 스킬까지 차례로 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checkGeneratedSkillTree = async (skillPaths: SkillPaths, visiting: Set<string>, completed: Set<string>): Promise<void> => {
	if (completed.has(skillPaths.skillName)) return;
	if (visiting.has(skillPaths.skillName)) throw new Error(`Circular generated companion check detected at "${skillPaths.skillName}".`);

	visiting.add(skillPaths.skillName);
	const localDocument = await readSkillDocument(skillPaths);
	await assertProgressiveSkillEntrypoint(skillPaths, localDocument);
	const dependencies = parseDependencyDeclaration(localDocument.skillName, localDocument.metadata);
	const targetSkillRootDir = path.dirname(skillPaths.skillDir);
	const directCompanionPaths: SkillPaths[] = [];

	for (const companion of dependencies.companions) {
		if (!(await isBuildableSkill(companion.skill, targetSkillRootDir))) {
			throw new Error(`Companion skill "${companion.skill}" referenced by "${localDocument.skillName}" is not buildable.`);
		}

		const companionPaths = buildSkillPaths(companion.skill, targetSkillRootDir);
		const companionDocument = await readSkillDocument(companionPaths);
		await assertProgressiveSkillEntrypoint(companionPaths, companionDocument);
		directCompanionPaths.push(companionPaths);
	}

	if (localDocument.metadata.layered) await assertFreshEntrypoint(skillPaths, localDocument);
	else await assertFreshRoutingFiles(skillPaths, localDocument, dependencies.companions);

	for (const companionPaths of directCompanionPaths) {
		await checkGeneratedSkillTree(companionPaths, visiting, completed);
	}

	visiting.delete(skillPaths.skillName);
	completed.add(skillPaths.skillName);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 `SKILL.md` 확인
//
// @desc  규칙 목록이 현재 규칙으로 만든 결과와 다른 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertFreshEntrypoint = async (skillPaths: SkillPaths, document: LoadedSkillDocument): Promise<void> => {
	const contractFileNames = await readGeneratedDirectoryFileNames(skillPaths.ruleContractsDir);
	if (contractFileNames.length > 0) throw new Error(`${skillPaths.skillName}: a layered skill has no contracts: ${contractFileNames[0]}.`);

	const actual = await readGeneratedRegularFile(skillPaths.skillEntrypointPath);
	if (actual === renderSkillEntrypoint(actual, document.rules)) return;

	throw new Error(`${skillPaths.skillName}: stale generated rule list in ${skillPaths.skillEntrypointPath}. Run the skill build.`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 옛 구조의 생성물 확인
//
// @desc  `RULES_INDEX.md`나 contract가 현재 규칙으로 만든 결과와 다른 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertFreshRoutingFiles = async (
	skillPaths: SkillPaths,
	localDocument: LoadedSkillDocument,
	companions: SkillCompanion[],
): Promise<void> => {
	const actualContractFileNames = await readGeneratedDirectoryFileNames(skillPaths.ruleContractsDir);
	const expectedMarkdown = generateRulesIndexMarkdown(localDocument, companions);
	let actualMarkdown: string;

	try {
		actualMarkdown = await readGeneratedRegularFile(skillPaths.rulesIndexPath);
	} catch (error) {
		const errorCode = (error as NodeJS.ErrnoException).code;
		if (errorCode === "ENOENT") {
			throw new Error(`${skillPaths.skillName}: missing generated RULES_INDEX.md at ${skillPaths.rulesIndexPath}. Run the skill build.`);
		}

		throw error;
	}

	if (actualMarkdown !== expectedMarkdown) {
		throw new Error(`${skillPaths.skillName}: stale generated RULES_INDEX.md at ${skillPaths.rulesIndexPath}. Run the skill build.`);
	}

	const expectedContracts = new Map<string, string>(
		localDocument.rules.map((rule) => [`${toRuleId(rule)}.md`, generateRuleContractMarkdown(rule)]),
	);

	for (const [fileName, expectedContract] of expectedContracts) {
		const contractPath = path.join(skillPaths.ruleContractsDir, fileName);
		let actualContract: string;

		try {
			actualContract = await readGeneratedRegularFile(contractPath);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") {
				throw new Error(`${skillPaths.skillName}: missing generated contract "${fileName}" at ${contractPath}. Run the skill build.`);
			}

			throw error;
		}

		if (actualContract !== expectedContract) {
			throw new Error(`${skillPaths.skillName}: stale generated contract "${fileName}" at ${contractPath}. Run the skill build.`);
		}
	}

	const unexpectedContractFileNames = actualContractFileNames.filter((fileName) => !expectedContracts.has(fileName));
	if (unexpectedContractFileNames.length > 0) {
		throw new Error(
			`${skillPaths.skillName}: unexpected generated contract files: ${unexpectedContractFileNames.join(", ")}. Run the skill build.`,
		);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 생성물 확인
//
// @desc  스킬과 모든 companion의 생성물이 최신인지 확인하며, 최신이 아닌 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const checkGeneratedSkill = async (skillPaths: SkillPaths): Promise<void> => {
	await checkGeneratedSkillTree(skillPaths, new Set(), new Set());
};
