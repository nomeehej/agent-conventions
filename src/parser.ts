import {readFile, readdir} from "node:fs/promises";
import path from "node:path";

import {assertRealSkillDirectory, buildSkillPaths, isBuildableSkill} from "./config.js";
import {isLayeredEntrypoint, parseEntrypointCompanions, toRuleStableId} from "./layers.js";
import type {LoadedSkillDocument, SkillPaths, SkillRule} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 frontmatter의 형식
//
// allowedRuleFrontmatterKeys  규칙에 적을 수 있는 키입니다. 목록에 없는 키는 오류로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const allowedRuleFrontmatterKeys = new Set(["layer", "checkedBy", "readWhen"]);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한 줄 값의 해석
//
// @desc  양 끝의 공백과 따옴표를 제외한 값을 반환하며, 따옴표의 짝이 맞지 않거나 여러 줄 표시인 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseScalarValue = (rawValueSource: string, key: string): string => {
	const rawValue = rawValueSource.trim();
	if (/^[>|][+-]?$/.test(rawValue)) throw new Error(`Frontmatter key "${key}" must stay on one line.`);

	const openingQuote = rawValue[0];
	if (openingQuote !== '"' && openingQuote !== "'") return rawValue;
	if (rawValue.length < 2 || rawValue.at(-1) !== openingQuote) throw new Error(`Unmatched quoted scalar for frontmatter key "${key}".`);

	return rawValue.slice(1, -1);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일의 해석
//
// @desc  규칙 파일을 frontmatter와 본문으로 나누어 반환하며, 허용하지 않는 키나 형식인 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseFrontmatter = (source: string): {frontmatter: Record<string, string>; body: string} => {
	const normalizedSource = source.replace(/\r\n/g, "\n");
	const match = normalizedSource.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!match) throw new Error("Missing or unmatched frontmatter block.");

	const [, frontmatterSource = "", body = ""] = match;
	const frontmatter: Record<string, string> = {};

	for (const line of frontmatterSource.split("\n")) {
		if (line.trim().length === 0) continue;

		const scalarMatch = line.match(/^([A-Za-z][A-Za-z0-9]*):(.*)$/);
		if (!scalarMatch) throw new Error(`Invalid frontmatter line "${line}". Scalar values must stay on one line.`);

		const [, key = "", rawValueSource = ""] = scalarMatch;
		if (!allowedRuleFrontmatterKeys.has(key)) throw new Error(`Unknown frontmatter key "${key}".`);
		if (Object.hasOwn(frontmatter, key)) throw new Error(`Duplicate frontmatter key "${key}".`);

		frontmatter[key] = parseScalarValue(rawValueSource, key);
	}

	return {frontmatter, body: body.trimStart()};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일명의 조회
//
// @desc  스킬의 규칙 파일명을 정렬하여 반환하며, `_`로 시작하는 파일과 `README.md`는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillRuleFileNames = async (skillPaths: SkillPaths): Promise<string[]> => {
	let entries: string[];

	try {
		entries = await readdir(skillPaths.rulesDir);
	} catch (error) {
		throw new Error(`${skillPaths.skillName}: skill is missing readable rules/ at ${skillPaths.rulesDir}.`, {cause: error});
	}

	return entries.filter((fileName) => fileName.endsWith(".md") && !fileName.startsWith("_") && fileName !== "README.md").sort();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 규칙 조회
//
// @desc  스킬의 모든 규칙을 읽어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillRules = async (skillPaths: SkillPaths): Promise<SkillRule[]> => {
	const ruleFileNames = await readSkillRuleFileNames(skillPaths);
	const rules: SkillRule[] = [];

	for (const fileName of ruleFileNames) {
		const source = await readFile(path.join(skillPaths.rulesDir, fileName), "utf8");
		let parsed: ReturnType<typeof parseFrontmatter>;

		try {
			parsed = parseFrontmatter(source);
		} catch (error) {
			throw new Error(`${skillPaths.skillName}: ${fileName} ${error instanceof Error ? error.message : String(error)}`);
		}

		const {frontmatter, body} = parsed;

		rules.push({
			fileName,
			prefix: toRuleStableId(fileName).split("-")[0] ?? "",
			title: /^# (.+)$/m.exec(body)?.[1] ?? "",
			body,
			layer: frontmatter.layer,
			checkedBy: frontmatter.checkedBy,
			readWhen: frontmatter.readWhen,
		});
	}

	return rules;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `SKILL.md`의 조회
//
// @desc  `SKILL.md`의 글을 반환하며, 읽을 수 없거나 규칙 목록의 표시가 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readEntrypoint = async (skillPaths: SkillPaths): Promise<string> => {
	let source: string;

	try {
		source = await readFile(skillPaths.skillEntrypointPath, "utf8");
	} catch (error) {
		throw new Error(`${skillPaths.skillName}: skill is missing readable SKILL.md at ${skillPaths.skillEntrypointPath}.`, {cause: error});
	}

	if (!isLayeredEntrypoint(source)) throw new Error(`${skillPaths.skillName}: SKILL.md needs the rule list markers.`);

	return source;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 문서의 조회
//
// @desc  스킬의 companion 이름과 규칙을 읽어 반환하며, companion의 문서는 포함하지 않고 규칙이 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillDocument = async (skillPaths: SkillPaths): Promise<LoadedSkillDocument> => {
	await assertRealSkillDirectory(skillPaths);
	const companions = parseEntrypointCompanions(await readEntrypoint(skillPaths));

	const rules = await readSkillRules(skillPaths);
	if (rules.length === 0) throw new Error(`${skillPaths.skillName}: skill has no rule files in ${skillPaths.rulesDir}.`);

	return {skillName: skillPaths.skillName, companions, rules};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion을 포함한 문서의 조회
//
// @desc  companion의 문서부터 의존하는 순서로 documents에 담으며, companion이 순환하거나 빌드할 수 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const loadSkillDocuments = async (
	skillPaths: SkillPaths,
	lineage: string[],
	documents: Map<string, LoadedSkillDocument>,
): Promise<void> => {
	if (documents.has(skillPaths.skillName)) return;

	const document = await readSkillDocument(skillPaths);
	const targetSkillRootDir = path.dirname(skillPaths.skillDir);
	const nextLineage = [...lineage, skillPaths.skillName];

	for (const companion of document.companions) {
		if (nextLineage.includes(companion)) {
			throw new Error(`Circular skill companions detected: ${[...nextLineage, companion].join(" -> ")}.`);
		}
		if (!(await isBuildableSkill(companion, targetSkillRootDir))) {
			throw new Error(`Companion skill "${companion}" referenced by "${skillPaths.skillName}" is not buildable.`);
		}

		await loadSkillDocuments(buildSkillPaths(companion, targetSkillRootDir), nextLineage, documents);
	}

	documents.set(skillPaths.skillName, document);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 의존하는 순서의 문서 조회
//
// @desc  스킬과 모든 companion의 문서를 의존하는 순서로 하나씩 반환하며, 스킬의 문서는 목록의 끝에 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readResolvedSkillDocuments = async (skillPaths: SkillPaths): Promise<LoadedSkillDocument[]> => {
	const documents = new Map<string, LoadedSkillDocument>();
	await loadSkillDocuments(skillPaths, [], documents);

	return [...documents.values()];
};
