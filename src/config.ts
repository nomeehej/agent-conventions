import {constants} from "node:fs";
import {access, lstat, readFile, readdir, realpath} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

import {assertValidSkillName} from "./dependencies.js";
import {isLayeredEntrypoint} from "./layers.js";
import type {CliArgs, PackagePaths, SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장소의 경로
//
// repoDir  `package.json`이 저장소의 루트에 있으므로 packageDir과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.resolve(currentDir, "..");
const repoDir = packageDir;
const skillRootDir = path.join(repoDir, "skill");
export const packagePaths: PackagePaths = {currentDir, packageDir, repoDir, skillRootDir};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 루트의 확인
//
// @desc  스킬 루트가 폴더가 아니거나 심볼릭 링크인 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRealSkillRootDirectory = async (targetSkillRootDir: string): Promise<void> => {
	const resolvedSkillRootDir = path.resolve(targetSkillRootDir);
	const rootStats = await lstat(resolvedSkillRootDir);
	if (!rootStats.isDirectory()) throw new Error(`Skill root must be a real directory, not a symlink or file: ${resolvedSkillRootDir}`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령 인자의 해석
//
// @desc  `--all`, `--skill`, `--skill-root`를 읽어 반환하며, 대상을 지정하지 않은 경우 모든 스킬을 대상으로 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseCliArgs = (args: string[]): CliArgs => {
	const all = args.includes("--all");
	const skillArg = args.find((arg) => arg.startsWith("--skill="));
	const skill = skillArg ? skillArg.slice("--skill=".length) : undefined;
	const skillRootArgs = args.filter((arg) => arg.startsWith("--skill-root="));
	if (skillRootArgs.length > 1) throw new Error("Use --skill-root=<absolute-path> at most once.");

	const rawSkillRootDir = skillRootArgs[0]?.slice("--skill-root=".length);
	if (rawSkillRootDir !== undefined && (!rawSkillRootDir || !path.isAbsolute(rawSkillRootDir))) {
		throw new Error("--skill-root must be a non-empty absolute path.");
	}

	const parsedSkillRoot = rawSkillRootDir ? {skillRootDir: path.resolve(rawSkillRootDir)} : {};

	if (!all && !skill) return {all: true, skill: undefined, ...parsedSkillRoot};
	if (all && skill) throw new Error("Use either --all or --skill=<name>, not both.");

	return {all, skill, ...parsedSkillRoot};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 파일 경로 조회
//
// @desc     스킬의 이름으로 원본과 생성물의 절대 경로를 만들어 반환하며, 스킬 루트를 벗어나는 이름인 경우 오류를 발생시킵니다.
// @caution  경로만 계산하며, 파일이 있는지는 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 폴더의 확인
//
// @desc  스킬 폴더가 스킬 루트의 실제 하위 폴더가 아닌 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRealSkillDirectory = async (skillPaths: SkillPaths): Promise<void> => {
	const configuredSkillRootDir = path.dirname(skillPaths.skillDir);
	await assertRealSkillRootDirectory(configuredSkillRootDir);
	const skillStats = await lstat(skillPaths.skillDir);
	if (!skillStats.isDirectory()) throw new Error(`Skill must be a real directory, not a symlink or file: ${skillPaths.skillDir}`);

	const [realSkillRootDir, realSkillDir] = await Promise.all([realpath(configuredSkillRootDir), realpath(skillPaths.skillDir)]);
	if (path.dirname(realSkillDir) !== realSkillRootDir) {
		throw new Error(`Skill directory must remain a real direct child of its configured root: ${skillPaths.skillDir}`);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 이름의 목록 조회
//
// @desc     스킬 루트에 있는 폴더의 이름을 정렬하여 반환합니다.
// @caution  스킬이 아닌 폴더도 포함되므로, 호출하는 곳에서 isBuildableSkill로 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listSkillNames = async (targetSkillRootDir: string = skillRootDir): Promise<string[]> => {
	await assertRealSkillRootDirectory(targetSkillRootDir);
	const entries = await readdir(targetSkillRootDir, {withFileTypes: true});

	return entries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대상 스킬의 경로 조회
//
// @desc     명령 인자로 지정한 스킬의 경로를 반환하며, 지정한 스킬을 빌드할 수 없는 경우 오류를 발생시킵니다.
// @caution  모든 스킬이 대상인 경우, 빌드할 수 없는 폴더는 오류 없이 제외됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const loadTargetSkillPaths = async (args: string[]): Promise<SkillPaths[]> => {
	const {all, skill, skillRootDir: targetSkillRootDir = skillRootDir} = parseCliArgs(args);
	const targetSkillNames = all ? await listSkillNames(targetSkillRootDir) : [skill];
	const targets: SkillPaths[] = [];

	for (const skillName of targetSkillNames) {
		if (!skillName) continue;
		if (!(await isBuildableSkill(skillName, targetSkillRootDir))) {
			if (all) continue;

			throw new Error(`Skill "${skillName}" is not buildable yet. Expected rules/_sections.md and metadata.json under skill/${skillName}.`);
		}

		targets.push(buildSkillPaths(skillName, targetSkillRootDir));
	}

	return targets;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 확인
//
// @desc  `SKILL.md`에 규칙 목록의 표시가 있는 경우 참을 반환하며, `SKILL.md`가 없는 경우 거짓을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isLayeredSkill = async (skillPaths: SkillPaths): Promise<boolean> => {
	try {
		return isLayeredEntrypoint(await readFile(skillPaths.skillEntrypointPath, "utf8"));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;

		throw error;
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 빌드할 수 있는 스킬의 판정
//
// @desc  스킬 폴더에 `metadata.json`과 `rules/_sections.md`가 모두 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isBuildableSkill = async (skillName: string, targetSkillRootDir: string = skillRootDir): Promise<boolean> => {
	const skillPaths = buildSkillPaths(skillName, targetSkillRootDir);

	try {
		await assertRealSkillDirectory(skillPaths);
		if (await isLayeredSkill(skillPaths)) return true;

		await access(skillPaths.metadataPath, constants.F_OK);
		await access(skillPaths.sectionsPath, constants.F_OK);
		return true;
	} catch {
		return false;
	}
};
