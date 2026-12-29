import {constants} from "node:fs";
import {access, lstat, readdir, realpath} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

import {assertValidSkillName} from "./dependencies.js";
import type {CliArgs, PackagePaths, SkillPaths} from "./types.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.resolve(currentDir, "..");

// package.json이 저장소 루트에 있어 packageDir과 repoDir이 같습니다.
const repoDir = packageDir;
const skillRootDir = path.join(repoDir, "skill");

export const packagePaths: PackagePaths = {currentDir, packageDir, repoDir, skillRootDir};

// ----------------------------------------------------------------------------------------
// 공개 규칙 페이지 생성 경로
//
// 생성물은 커밋 대상에서 제외합니다.
// ----------------------------------------------------------------------------------------
export const siteOutputDir = path.join(repoDir, "content", "public", "convention");

const assertRealSkillRootDirectory = async (targetSkillRootDir: string): Promise<void> => {
	const resolvedSkillRootDir = path.resolve(targetSkillRootDir);
	const rootStats = await lstat(resolvedSkillRootDir);

	if (!rootStats.isDirectory()) {
		throw new Error(`Skill root must be a real directory, not a symlink or file: ${resolvedSkillRootDir}`);
	}
};

export const parseCliArgs = (args: string[]): CliArgs => {
	const all = args.includes("--all");
	const skillArg = args.find((arg) => arg.startsWith("--skill="));
	const skill = skillArg ? skillArg.slice("--skill=".length) : undefined;
	const skillRootArgs = args.filter((arg) => arg.startsWith("--skill-root="));

	if (skillRootArgs.length > 1) {
		throw new Error("Use --skill-root=<absolute-path> at most once.");
	}

	const rawSkillRootDir = skillRootArgs[0]?.slice("--skill-root=".length);

	if (rawSkillRootDir !== undefined && (!rawSkillRootDir || !path.isAbsolute(rawSkillRootDir))) {
		throw new Error("--skill-root must be a non-empty absolute path.");
	}

	const parsedSkillRoot = rawSkillRootDir ? {skillRootDir: path.resolve(rawSkillRootDir)} : {};

	if (!all && !skill) return {all: true, skill: undefined, ...parsedSkillRoot};

	if (all && skill) {
		throw new Error("Use either --all or --skill=<name>, not both.");
	}

	return {all, skill, ...parsedSkillRoot};
};

export const buildSkillPaths = (skillName: string, targetSkillRootDir: string = skillRootDir): SkillPaths => {
	assertValidSkillName(skillName);
	const resolvedSkillRootDir = path.resolve(targetSkillRootDir);
	const skillDir = path.resolve(resolvedSkillRootDir, skillName);

	if (path.dirname(skillDir) !== resolvedSkillRootDir) {
		throw new Error(`Skill: invalid skill name "${skillName}". Resolved path must remain an immediate child of the skill root.`);
	}

	return {
		skillName,
		skillDir,
		rulesDir: path.join(skillDir, "rules"),
		metadataPath: path.join(skillDir, "metadata.json"),
		skillEntrypointPath: path.join(skillDir, "SKILL.md"),
		sectionsPath: path.join(skillDir, "rules", "_sections.md"),
		rulesIndexPath: path.join(skillDir, "RULES_INDEX.md"),
		ruleContractsDir: path.join(skillDir, "contracts"),
		routingEvalsPath: path.join(skillDir, "routing-evals.json"),
	};
};

export const assertRealSkillDirectory = async (skillPaths: SkillPaths): Promise<void> => {
	const configuredSkillRootDir = path.dirname(skillPaths.skillDir);
	await assertRealSkillRootDirectory(configuredSkillRootDir);
	const skillStats = await lstat(skillPaths.skillDir);

	if (!skillStats.isDirectory()) {
		throw new Error(`Skill must be a real directory, not a symlink or file: ${skillPaths.skillDir}`);
	}

	const [realSkillRootDir, realSkillDir] = await Promise.all([realpath(configuredSkillRootDir), realpath(skillPaths.skillDir)]);

	if (path.dirname(realSkillDir) !== realSkillRootDir) {
		throw new Error(`Skill directory must remain a real direct child of its configured root: ${skillPaths.skillDir}`);
	}
};

export const listSkillNames = async (targetSkillRootDir: string = skillRootDir): Promise<string[]> => {
	await assertRealSkillRootDirectory(targetSkillRootDir);
	const entries = await readdir(targetSkillRootDir, {withFileTypes: true});

	return entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();
};

// ----------------------------------------------------------------------------------------
// CLI 인자가 가리키는 buildable skill 경로 목록
//
// 이름을 지정했는데 buildable이 아니면 오류입니다.
// ----------------------------------------------------------------------------------------
export const loadTargetSkillPaths = async (args: string[]): Promise<SkillPaths[]> => {
	const {all, skill, skillRootDir: targetSkillRootDir = skillRootDir} = parseCliArgs(args);
	const targetSkillNames = all ? await listSkillNames(targetSkillRootDir) : [skill];
	const targets: SkillPaths[] = [];

	for (const skillName of targetSkillNames) {
		if (!skillName) {
			continue;
		}

		if (!(await isBuildableSkill(skillName, targetSkillRootDir))) {
			if (all) {
				continue;
			}

			throw new Error(`Skill "${skillName}" is not buildable yet. Expected rules/_sections.md and metadata.json under skill/${skillName}.`);
		}

		targets.push(buildSkillPaths(skillName, targetSkillRootDir));
	}

	return targets;
};

export const isBuildableSkill = async (skillName: string, targetSkillRootDir: string = skillRootDir): Promise<boolean> => {
	const skillPaths = buildSkillPaths(skillName, targetSkillRootDir);

	try {
		await assertRealSkillDirectory(skillPaths);
		await access(skillPaths.metadataPath, constants.F_OK);
		await access(skillPaths.sectionsPath, constants.F_OK);
		return true;
	} catch {
		return false;
	}
};
