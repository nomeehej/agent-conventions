import {readFile} from "node:fs/promises";
import path from "node:path";

import {buildSkillPaths, isBuildableSkill, listSkillNames} from "./config.js";
import {
	assertRoutingCondition,
	assertValidRoutingIdentifier,
	assertValidRuleTarget,
	toRuleStableId,
	parseDependencyDeclaration,
} from "./dependencies.js";
import type {DependencyDeclaration} from "./dependencies.js";
import {
	assertRuleLayers,
	checkedSectionHeading,
	listEndMarker,
	listStartMarker,
	listUnknownRuleNumbers,
	maxSkillBodyChars,
	toRuleNumber,
} from "./layers.js";
import {readSkillDocument, readSkillRuleFileNames} from "./parser.js";
import {assertProgressiveSkillEntrypoint} from "./progressive.js";
import {assertRuleDiscipline} from "./rule-discipline.js";
import {validateRoutingEvalManifest} from "./routing-evals.js";
import {generateRuleContractMarkdown} from "./routing.js";
import type {LoadedSkillDocument, SkillMetadata, SkillPaths, SkillRule} from "./types.js";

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

		for (const companion of candidate.metadata.companions ?? []) {
			const parents = parentsBySkill.get(companion.skill) ?? new Set<string>();
			parents.add(candidateName);
			parentsBySkill.set(companion.skill, parents);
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

interface LocalValidationResult {
	document: LoadedSkillDocument;
	dependencies: DependencyDeclaration;
	ruleCount: number;
	sectionCount: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 메타데이터의 확인
//
// @desc  필수 항목이 없거나 비어 있는 경우 오류를 발생시키며, companion 선언의 해석 결과를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const validateMetadata = (skillName: string, metadata: SkillMetadata): DependencyDeclaration => {
	const rawMetadata = metadata as unknown as Record<string, unknown>;
	const dependencies = parseDependencyDeclaration(skillName, metadata);

	for (const requiredKey of ["title", "version", "organization", "abstract"] as const) {
		const value = rawMetadata[requiredKey];
		if (typeof value !== "string" || value.trim().length === 0) throw new Error(`${skillName}: metadata.json must include ${requiredKey}.`);
	}

	return dependencies;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 항목의 확인
//
// @desc  옛 구조 규칙의 등급, 태그, 적용 조건, 다른 규칙의 참조를 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRoutingMetadata = (skillName: string, rule: SkillRule): void => {
	const ruleId = toRuleStableId(rule.fileName);

	if (!rule.impact) throw new Error(`${skillName}: ${rule.fileName} is missing frontmatter key "impact".`);
	if (!rule.impactDescription) throw new Error(`${skillName}: ${rule.fileName} is missing frontmatter key "impactDescription".`);
	if (rule.tags.length === 0) throw new Error(`${skillName}: ${rule.fileName} is missing frontmatter key "tags".`);

	assertValidRoutingIdentifier(ruleId, `${skillName}: ${rule.fileName} stable ID`);
	assertValidRoutingIdentifier(rule.prefix, `${skillName}: ${rule.fileName} section prefix`);

	for (const tag of rule.tags) {
		assertValidRoutingIdentifier(tag, `${skillName}: ${rule.fileName} tag`);
	}

	for (const reviewTarget of rule.reviewWith) {
		assertValidRuleTarget(reviewTarget, `${skillName}: ${rule.fileName}`, "reviewWith");
	}

	for (const requiredTarget of rule.requiresSelected) {
		assertValidRuleTarget(requiredTarget, `${skillName}: ${rule.fileName}`, "requiresSelected");
	}

	assertRoutingCondition(rule.appliesWhen, `${skillName}: ${rule.fileName} appliesWhen`);
	generateRuleContractMarkdown(rule);

	if (new Set(rule.reviewWith).size !== rule.reviewWith.length) {
		throw new Error(`${skillName}: ${rule.fileName} reviewWith must not contain duplicates.`);
	}
	if (new Set(rule.requiresSelected).size !== rule.requiresSelected.length) {
		throw new Error(`${skillName}: ${rule.fileName} requiresSelected must not contain duplicates.`);
	}
	if (rule.reviewWith.includes(ruleId) || rule.requiresSelected.includes(ruleId)) {
		throw new Error(`${skillName}: ${rule.fileName} routing targets must not reference the rule itself.`);
	}

	const overlappingTargets = rule.requiresSelected.filter((target) => rule.reviewWith.includes(target));
	if (overlappingTargets.length > 0) {
		throw new Error(
			`${skillName}: ${rule.fileName} targets must not appear in both requiresSelected and reviewWith: ${overlappingTargets.join(", ")}.`,
		);
	}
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
// 스킬 하나의 확인
//
// @desc        companion을 제외한 스킬의 메타데이터, 섹션, 규칙을 확인하며, 읽은 문서와 규칙의 수를 반환합니다.
// @constraint  대비할 코드가 없는 규칙은 Correct만 있으므로, Incorrect가 없어도 허용합니다.
// @constraint  규칙은 파일명의 번호로 찾으므로, 번호는 섹션의 번호와 일치하고 1부터 빠짐없이 이어져야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const validateLocalSkill = async (skillPaths: SkillPaths): Promise<LocalValidationResult> => {
	const document = await readSkillDocument(skillPaths);
	const {metadata, rules, sections} = document;
	const ruleFileNames = await readSkillRuleFileNames(skillPaths);
	const dependencies = metadata.layered
		? parseDependencyDeclaration(skillPaths.skillName, metadata)
		: validateMetadata(skillPaths.skillName, metadata);
	await assertProgressiveSkillEntrypoint(skillPaths, document);
	assertRuleLayers(document);
	if (metadata.layered) await assertEntrypointSize(skillPaths);

	if (sections.length === 0) throw new Error(`${skillPaths.skillName}: rules/_sections.md must define at least one section.`);

	for (const section of sections) {
		if (!section.titleKo) {
			throw new Error(`${skillPaths.skillName}: section "${section.title}" is missing "**TitleKo:**" in rules/_sections.md.`);
		}
	}

	for (const section of sections) {
		assertValidRoutingIdentifier(section.prefix, `${skillPaths.skillName}: section prefix`);
	}

	const validPrefixes = new Set(sections.map((section) => section.prefix));

	for (const rule of rules) {
		if (!validPrefixes.has(rule.prefix)) throw new Error(`${skillPaths.skillName}: unknown prefix "${rule.prefix}" in ${rule.fileName}.`);
		if (!rule.title) throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "title".`);
		if (!rule.titleKo) throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "titleKo".`);

		if (!metadata.layered) assertRoutingMetadata(skillPaths.skillName, rule);
		if (!rule.body.includes("**Correct")) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} must contain at least one Correct section.`);
		}
	}

	for (const section of sections) {
		const sectionRules = rules.filter((rule) => rule.prefix === section.prefix);
		const numberedOrders: number[] = [];

		for (const rule of sectionRules) {
			const numbered = /^(\d+)-(\d+)-/.exec(rule.fileName);
			if (!numbered) continue;
			if (Number(numbered[1]) !== section.order) {
				throw new Error(`${skillPaths.skillName}: ${rule.fileName} filename section number must match section order ${section.order}.`);
			}

			numberedOrders.push(Number(numbered[2]));
		}

		if (numberedOrders.length === 0) continue;
		if (numberedOrders.length !== sectionRules.length) {
			throw new Error(`${skillPaths.skillName}: section "${section.prefix}" mixes numbered and unnumbered rule filenames.`);
		}

		numberedOrders.sort((left, right) => left - right);
		numberedOrders.forEach((order, index) => {
			if (order !== index + 1) {
				throw new Error(
					`${skillPaths.skillName}: section "${section.prefix}" filename rule numbers must run 1..${numberedOrders.length}; found ${numberedOrders.join(", ")}.`,
				);
			}
		});
	}

	return {document, dependencies, ruleCount: ruleFileNames.length, sectionCount: sections.length};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion을 포함한 확인의 조건
//
// lineage  현재 스킬에 이르기까지 거친 스킬의 이름입니다. 순환을 찾는 데 사용됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ValidateSkillTreeArgs {
	skillPaths: SkillPaths;
	lineage: string[];
	validatedSkillNames: Set<string>;
	documents: Map<string, LoadedSkillDocument>;
	dependenciesBySkill: Map<string, DependencyDeclaration>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion을 포함한 스킬의 확인
//
// @desc  스킬과 모든 companion을 차례로 확인하며, companion이 순환하거나 빌드할 수 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const validateSkillTree = async (args: ValidateSkillTreeArgs): Promise<LocalValidationResult> => {
	const cachedDocument = args.documents.get(args.skillPaths.skillName);
	const cachedDependencies = args.dependenciesBySkill.get(args.skillPaths.skillName);
	if (args.validatedSkillNames.has(args.skillPaths.skillName) && cachedDocument && cachedDependencies) {
		return {
			document: cachedDocument,
			dependencies: cachedDependencies,
			ruleCount: cachedDocument.rules.length,
			sectionCount: cachedDocument.sections.length,
		};
	}

	const localResult = await validateLocalSkill(args.skillPaths);
	args.documents.set(args.skillPaths.skillName, localResult.document);
	args.dependenciesBySkill.set(args.skillPaths.skillName, localResult.dependencies);
	const nextLineage = [...args.lineage, args.skillPaths.skillName];
	const targetSkillRootDir = path.dirname(args.skillPaths.skillDir);

	for (const dependencyName of localResult.dependencies.skillNames) {
		if (nextLineage.includes(dependencyName)) {
			throw new Error(`Circular skill companions detected: ${[...nextLineage, dependencyName].join(" -> ")}.`);
		}
		if (!(await isBuildableSkill(dependencyName, targetSkillRootDir))) {
			throw new Error(`Companion skill "${dependencyName}" referenced by "${args.skillPaths.skillName}" is not buildable.`);
		}

		await validateSkillTree({
			skillPaths: buildSkillPaths(dependencyName, targetSkillRootDir),
			lineage: nextLineage,
			validatedSkillNames: args.validatedSkillNames,
			documents: args.documents,
			dependenciesBySkill: args.dependenciesBySkill,
		});
	}

	args.validatedSkillNames.add(args.skillPaths.skillName);
	return localResult;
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
// 활성화될 수 있는 companion의 조회
//
// @desc  스킬에서 직접 또는 간접적으로 활성화되는 모든 companion의 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectReachableSkillNames = (
	skillName: string,
	dependenciesBySkill: Map<string, DependencyDeclaration>,
	collected: Set<string> = new Set(),
): Set<string> => {
	for (const dependencyName of dependenciesBySkill.get(skillName)?.skillNames ?? []) {
		if (collected.has(dependencyName)) continue;

		collected.add(dependencyName);
		collectReachableSkillNames(dependencyName, dependenciesBySkill, collected);
	}

	return collected;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 확인
//
// @desc  `reviewWith`와 `requiresSelected`에서 없는 규칙이나 companion이 아닌 스킬을 가리키는 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const validateRoutingTargets = (
	documents: Map<string, LoadedSkillDocument>,
	dependenciesBySkill: Map<string, DependencyDeclaration>,
): void => {
	for (const [skillName, document] of documents) {
		const localRuleIds = new Set(document.rules.map((rule) => toRuleStableId(rule.fileName)));
		const reachableSkillNames = collectReachableSkillNames(skillName, dependenciesBySkill);

		for (const rule of document.rules) {
			for (const [fieldName, targets] of [
				["reviewWith", rule.reviewWith],
				["requiresSelected", rule.requiresSelected],
			] as const) {
				for (const target of targets) {
					const separatorIndex = target.indexOf("/");
					if (separatorIndex === -1) {
						if (!localRuleIds.has(target)) throw new Error(`${skillName}: ${rule.fileName} has unknown ${fieldName} target "${target}".`);

						continue;
					}

					const targetSkillName = target.slice(0, separatorIndex);
					const targetRuleId = target.slice(separatorIndex + 1);
					if (!targetSkillName || !targetRuleId || targetRuleId.includes("/") || !reachableSkillNames.has(targetSkillName)) {
						throw new Error(`${skillName}: ${rule.fileName} has unreachable ${fieldName} target "${target}".`);
					}

					const targetDocument = documents.get(targetSkillName);
					const targetExists = targetDocument?.rules.some((targetRule) => toRuleStableId(targetRule.fileName) === targetRuleId);
					if (!targetExists) throw new Error(`${skillName}: ${rule.fileName} has unknown ${fieldName} target "${target}".`);
				}
			}
		}
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 번호로 가리킨 규칙의 확인
//
// @desc  두 층 스킬의 `SKILL.md` 앞부분과 규칙에 없는 번호나 위 계층의 번호가 있는 경우 오류를 발생시킵니다.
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
// @desc  스킬의 구조, 참조, 문장, 라우팅 매니페스트를 확인하며, 위반이 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const validateSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const validatedSkillNames = new Set<string>();
	const documents = new Map<string, LoadedSkillDocument>();
	const dependenciesBySkill = new Map<string, DependencyDeclaration>();
	const rootResult = await validateSkillTree({skillPaths, lineage: [], validatedSkillNames, documents, dependenciesBySkill});

	validateRoutingTargets(documents, dependenciesBySkill);
	const skillRootDir = path.dirname(skillPaths.skillDir);
	const allRules = await collectAllRuleIds(skillRootDir);
	const skillsAbove = await collectSkillsAbove(skillPaths.skillName, skillRootDir);
	assertProseRuleReferences({document: rootResult.document, knownIds: allRules.ids, knownPrefixes: allRules.prefixes, skillsAbove});
	if (rootResult.document.metadata.layered) await assertRuleNumbers(skillPaths, rootResult.document, skillsAbove);
	assertRuleDiscipline(rootResult.document);

	if (!rootResult.document.metadata.layered) await validateRoutingEvalManifest(skillPaths);

	const dependencyCount = rootResult.dependencies.skillNames.length;
	const dependencySummary = dependencyCount > 0 ? ` plus ${dependencyCount} companion skill(s)` : "";
	console.log(
		`Validated ${skillPaths.skillName}: ${rootResult.ruleCount} local rule files across ${rootResult.sectionCount} sections${dependencySummary}.`,
	);
};
