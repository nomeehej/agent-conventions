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
	toRuleStableId,
} from "./layers.js";
import {readResolvedSkillDocuments, readSkillDocument, readSkillRuleFileNames} from "./parser.js";
import {assertRuleDiscipline} from "./rule-discipline.js";
import type {LoadedSkillDocument, SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문에 적힌 규칙 ID의 형식
//
// proseRuleReferencePattern  `query.select`와 같은 코드를 제외하도록, 하이픈이 세 개 이상인 이름만 찾습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const proseRuleReferencePattern = /`((?:[a-z][a-z0-9]*\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+){3,})`/g;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 확인 조건
//
// knownIds       모든 스킬의 규칙입니다. [format: 스킬/규칙 ID]
// knownPrefixes  규칙 ID의 첫 부분입니다. 여기에 없는 이름은 규칙이 아닌 코드로 처리합니다.
// skillsAbove    이 스킬을 companion으로 활성화하는 상위 스킬입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface AssertProseRuleReferencesArgs {
	document: LoadedSkillDocument;
	knownIds: ReadonlySet<string>;
	knownPrefixes: ReadonlySet<string>;
	skillsAbove: ReadonlySet<string>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문에 적힌 규칙 참조의 확인
//
// @desc        본문에서 없는 규칙이나 상위 스킬의 규칙을 가리키는 경우, 오류를 발생시킵니다.
// @constraint  없는 규칙의 ID는 읽는 사람이 찾을 수 없으므로, 검증에서 오류로 처리합니다.
// @constraint  tooling 규칙에는 도구의 규칙 이름이 많이 인용되므로, 스킬의 이름이 있는 참조만 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertProseRuleReferences = (args: AssertProseRuleReferencesArgs): void => {
	for (const rule of args.document.rules) {
		const prose = rule.body.replace(/```[\s\S]*?```/g, "");

		for (const [, reference] of prose.matchAll(proseRuleReferencePattern)) {
			const [ownerOrPrefix = "", nextSegment = ""] = reference.split("/");
			const localId = reference.includes("/") ? nextSegment : reference;

			if (reference.includes("/") && args.skillsAbove.has(ownerOrPrefix)) {
				throw new Error(
					`${args.document.skillName}: ${rule.fileName} prose references upper-layer rule "${reference}". ${args.document.skillName} 만 쓰는 쪽에서 끊긴다. skill 이름 없이 쓰거나 참조를 지워라.`,
				);
			}
			if (rule.prefix === "tooling" && !reference.includes("/")) continue;
			if (!args.knownPrefixes.has(localId.split("-")[0] ?? "")) continue;

			const key = reference.includes("/") ? reference : `${args.document.skillName}/${reference}`;
			if (!args.knownIds.has(key)) {
				throw new Error(
					`${args.document.skillName}: ${rule.fileName} prose references unknown rule "${reference}" (owner "${ownerOrPrefix}"). Use an existing rule ID or drop the backticks.`,
				);
			}
		}
	}
};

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
// @desc        파일명의 형식, 번호와 규칙 ID의 겹침, 섹션마다 번호의 차례를 확인하며, 섹션의 수를 반환합니다.
// @constraint  규칙은 번호나 규칙 ID로 찾으므로, 둘 다 스킬 안에서 하나여야 합니다.
// @constraint  같은 prefix의 규칙은 섹션 번호가 같고, 번호는 1부터 빠짐없이 이어져야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRuleOrder = (document: LoadedSkillDocument): number => {
	const positionsByPrefix = new Map<string, {section: number; order: number}[]>();
	const seen = new Set<string>();

	for (const rule of document.rules) {
		const numbered = /^(\d{2})-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(rule.fileName);
		if (!numbered) {
			throw new Error(
				`${document.skillName}: ${rule.fileName} filename must be "NN-MM-" and lowercase words joined by hyphens, then ".md".`,
			);
		}

		for (const key of [toRuleNumber(rule.fileName), toRuleStableId(rule.fileName)]) {
			if (seen.has(key)) throw new Error(`${document.skillName}: ${rule.fileName} repeats the rule number or ID "${key}".`);

			seen.add(key);
		}

		const position = {section: Number(numbered[1]), order: Number(numbered[2])};
		positionsByPrefix.set(rule.prefix, [...(positionsByPrefix.get(rule.prefix) ?? []), position]);
	}

	for (const [prefix, positions] of positionsByPrefix) {
		if (new Set(positions.map((position) => position.section)).size > 1) {
			throw new Error(`${document.skillName}: section "${prefix}" uses more than one filename section number.`);
		}

		const orders = positions.map((position) => position.order).sort((left, right) => left - right);
		if (orders.some((order, index) => order !== index + 1)) {
			throw new Error(
				`${document.skillName}: section "${prefix}" filename rule numbers must run 1..${orders.length}; found ${orders.join(", ")}.`,
			);
		}
	}

	return positionsByPrefix.size;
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
// 모든 규칙 ID의 조회
//
// @desc     모든 스킬의 규칙 ID와 ID의 첫 부분을 반환합니다.
// @caution  대상을 companion으로 좁히면, 하위 스킬에서 상위 스킬의 규칙을 제외한다고 적은 문장까지 오류로 처리됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectAllRuleIds = async (skillRootDir?: string): Promise<{ids: Set<string>; prefixes: Set<string>}> => {
	const ids = new Set<string>();
	const prefixes = new Set<string>();

	for (const skillName of await listSkillNames(skillRootDir)) {
		if (!(await isBuildableSkill(skillName, skillRootDir))) continue;

		for (const fileName of await readSkillRuleFileNames(buildSkillPaths(skillName, skillRootDir))) {
			const stableId = toRuleStableId(fileName);
			ids.add(`${skillName}/${stableId}`);
			prefixes.add(stableId.split("-")[0] ?? "");
		}
	}

	return {ids, prefixes};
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

	const allRules = await collectAllRuleIds(skillRootDir);
	const skillsAbove = await collectSkillsAbove(skillPaths.skillName, skillRootDir);
	assertProseRuleReferences({document: rootDocument, knownIds: allRules.ids, knownPrefixes: allRules.prefixes, skillsAbove});
	await assertRuleNumbers(skillPaths, rootDocument, skillsAbove);
	assertRuleDiscipline(rootDocument);

	const companionCount = rootDocument.companions.length;
	const companionSummary = companionCount > 0 ? ` plus ${companionCount} companion skill(s)` : "";
	console.log(
		`Validated ${skillPaths.skillName}: ${rootDocument.rules.length} local rule files across ${sectionCounts.get(skillPaths.skillName)} sections${companionSummary}.`,
	);
};
