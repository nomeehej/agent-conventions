import {readFile} from "node:fs/promises";
import path from "node:path";

import {buildSkillPaths, isBuildableSkill, listSkillNames} from "./config.js";
import {
	assertRuleLayers,
	checkedSectionHeading,
	listEndMarker,
	listStartMarker,
	listUnknownRuleNumbers,
	maxSkillBodyChars,
	toRuleNumber,
} from "./layers.js";
import {readResolvedSkillDocuments, readSkillDocument, readSkillRuleFileNames} from "./parser.js";
import {assertRuleDiscipline} from "./rule-discipline.js";
import type {LoadedSkillDocument, SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상위 스킬의 조회
//
// @desc        이 스킬을 companion으로 직접 또는 간접적으로 활성화하는 모든 스킬을 반환합니다.
// @constraint  하위 스킬만 설치한 프로젝트에서 참조가 끊기지 않도록, 하위 스킬의 본문에는 상위 스킬의 규칙을 적지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectSkillsAbove = async (skillName: string, skillRootDir?: string): Promise<Set<string>> => {
	const parentsBySkill = new Map<string, Set<string>>();

	for (const candidateName of await listSkillNames(skillRootDir)) {
		if (!(await isBuildableSkill(candidateName, skillRootDir))) continue;

		const candidate = await readSkillDocument(buildSkillPaths(candidateName, skillRootDir));

		for (const companion of candidate.companions) {
			const parents = parentsBySkill.get(companion) ?? new Set<string>();
			parents.add(candidateName);
			parentsBySkill.set(companion, parents);
		}
	}

	const above = new Set<string>();
	const pending = [...(parentsBySkill.get(skillName) ?? [])];

	while (pending.length > 0) {
		const parentName = pending.pop() as string;
		if (above.has(parentName)) continue;

		above.add(parentName);
		pending.push(...(parentsBySkill.get(parentName) ?? []));
	}

	return above;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `SKILL.md`의 크기 확인
//
// @desc  압축 뒤에 다시 들어오는 앞부분에 판단하는 규칙이 모두 들어가지 않는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertEntrypointSize = async (skillPaths: SkillPaths): Promise<void> => {
	const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const body = source.replace(/^---\n[\s\S]*?\n---\n/, "");
	const checkedStart = body.indexOf(checkedSectionHeading);
	const judgedLength = checkedStart === -1 ? body.indexOf(listEndMarker) : checkedStart;
	if (judgedLength > maxSkillBodyChars) {
		throw new Error(
			`${skillPaths.skillName}: SKILL.md puts ${judgedLength} characters before the checked rules, over ${maxSkillBodyChars}.`,
		);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 번호의 차례 확인
//
// @desc        파일명의 형식과 섹션마다 번호의 차례를 확인하며, 섹션의 수를 반환합니다.
// @constraint  규칙은 번호로 찾으므로, 파일명은 번호만 적고 섹션의 번호는 1부터 빠짐없이 이어져야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRuleOrder = (document: LoadedSkillDocument): number => {
	const ordersBySection = new Map<string, number[]>();

	for (const rule of document.rules) {
		const numbered = /^(\d{2})-(\d{2})\.md$/.exec(rule.fileName);
		if (!numbered) throw new Error(`${document.skillName}: ${rule.fileName} filename must be "NN-MM.md".`);

		const [, section = "", order = ""] = numbered;
		ordersBySection.set(section, [...(ordersBySection.get(section) ?? []), Number(order)]);
	}

	for (const [section, found] of ordersBySection) {
		const orders = found.toSorted((left, right) => left - right);
		if (orders.some((order, index) => order !== index + 1)) {
			throw new Error(`${document.skillName}: section ${section} rule numbers must run 1..${orders.length}; found ${orders.join(", ")}.`);
		}
	}

	return ordersBySection.size;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 하나의 확인
//
// @desc        companion을 제외한 스킬의 이름, 층, 크기, 번호, 예시를 확인하며, 섹션의 수를 반환합니다.
// @constraint  대비할 코드가 없는 규칙은 Correct만 있으므로, Incorrect가 없어도 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const validateLocalSkill = async (skillPaths: SkillPaths, document: LoadedSkillDocument): Promise<number> => {
	if (!/^[a-z0-9-]+$/.test(document.skillName)) {
		throw new Error(`${document.skillName}: skill name must use lowercase letters, numbers and hyphens, so a companion can name it.`);
	}

	assertRuleLayers(document);
	await assertEntrypointSize(skillPaths);

	for (const rule of document.rules) {
		if (!rule.body.includes("**Correct")) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} must contain at least one Correct section.`);
		}
	}

	return assertRuleOrder(document);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 번호로 가리킨 규칙의 확인
//
// @desc  `SKILL.md` 앞부분과 규칙에 없는 번호나 위 계층의 번호가 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRuleNumbers = async (
	skillPaths: SkillPaths,
	document: LoadedSkillDocument,
	skillsAbove: ReadonlySet<string>,
): Promise<void> => {
	const skillRootDir = path.dirname(skillPaths.skillDir);
	const skillNames = new Set<string>();
	const knownNumbers = new Set<string>();

	for (const skillName of await listSkillNames(skillRootDir)) {
		if (!(await isBuildableSkill(skillName, skillRootDir))) continue;

		skillNames.add(skillName);

		for (const fileName of await readSkillRuleFileNames(buildSkillPaths(skillName, skillRootDir))) {
			if (!skillsAbove.has(skillName)) knownNumbers.add(`${skillName} ${toRuleNumber(fileName)}`);
		}
	}

	const entrypoint = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const head = entrypoint.split(listStartMarker)[0] ?? "";
	const sources = [
		{name: "SKILL.md", source: head.replace(/^---\n[\s\S]*?\n---\n/, "")},
		...document.rules.map((rule) => ({name: rule.fileName, source: rule.body})),
	];
	const unknown = sources.flatMap(({name, source}) =>
		listUnknownRuleNumbers({source, skillName: document.skillName, skillNames, knownNumbers}).map((number) => `${name}: ${number}`),
	);
	if (unknown.length > 0) {
		throw new Error(`${document.skillName}: unknown rule number, or a number of an upper layer:\n  ${unknown.join("\n  ")}`);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 검증
//
// @desc  스킬과 모든 companion의 구조를 확인한 후 스킬의 참조와 문장을 확인하며, 위반이 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const validateSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const skillRootDir = path.dirname(skillPaths.skillDir);
	const documents = await readResolvedSkillDocuments(skillPaths);
	const sectionCounts = new Map<string, number>();

	for (const document of documents) {
		const documentPaths = buildSkillPaths(document.skillName, skillRootDir);
		sectionCounts.set(document.skillName, await validateLocalSkill(documentPaths, document));
	}

	const rootDocument = documents.at(-1);
	if (!rootDocument) throw new Error(`Failed to resolve root skill document for "${skillPaths.skillName}".`);

	const skillsAbove = await collectSkillsAbove(skillPaths.skillName, skillRootDir);
	await assertRuleNumbers(skillPaths, rootDocument, skillsAbove);
	assertRuleDiscipline(rootDocument);

	const companionCount = rootDocument.companions.length;
	const companionSummary = companionCount > 0 ? ` plus ${companionCount} companion skill(s)` : "";
	console.log(
		`Validated ${skillPaths.skillName}: ${rootDocument.rules.length} local rule files across ${sectionCounts.get(skillPaths.skillName)} sections${companionSummary}.`,
	);
};
