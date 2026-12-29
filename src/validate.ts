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
import {readSkillDocument, readSkillRuleFileNames} from "./parser.js";
import {assertProgressiveSkillEntrypoint} from "./progressive.js";
import {assertRuleDiscipline} from "./rule-discipline.js";
import {validateRoutingEvalManifest} from "./routing-evals.js";
import {generateRuleContractMarkdown} from "./routing.js";
import type {LoadedSkillDocument, SkillMetadata, SkillPaths} from "./types.js";

// ----------------------------------------------------------------------------------------
// 본문 백틱 안 규칙 ID 후보
//
// 화면에서 클릭 가능한 칩이라 해석되지 않으면 조용히 코드로 격하됩니다.
//
// 하이픈이 3개 이상인 것만 검사하므로 `import type`, `query.select` 같은 코드 조각과
// 갈립니다.
// ----------------------------------------------------------------------------------------
const proseRuleReferencePattern = /`((?:[a-z][a-z0-9]*\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+){3,})`/g;

interface AssertProseRuleReferencesArgs {
	document: LoadedSkillDocument;
	knownIds: ReadonlySet<string>;
	knownPrefixes: ReadonlySet<string>;
	skillsAbove: ReadonlySet<string>;
}

// ----------------------------------------------------------------------------------------
// 본문 산문의 규칙 ID 참조 검증
//
// 실재하는 규칙을 가리키는지 확인합니다. frontmatter 참조만 검사하면 규칙을 지울 때 본문
// 참조가 남아 화면 링크가 사라지기 때문입니다.
//
// 외부 도구 규칙 이름과 가르려고 첫 마디가 우리 section 접두사인 것만 검사합니다. 도구
// 설정을 담은 `tooling` 규칙은 stylelint, biome 규칙 이름을 대량 인용하므로 건너뜁니다.
// ----------------------------------------------------------------------------------------
const assertProseRuleReferences = (args: AssertProseRuleReferencesArgs): void => {
	for (const rule of args.document.rules) {
		// 코드 펜스 안은 실제 코드라 검사에서 제외합니다.
		const prose = rule.body.replace(/```[\s\S]*?```/g, "");

		for (const [, reference] of prose.matchAll(proseRuleReferencePattern)) {
			const [ownerOrPrefix = "", nextSegment = ""] = reference.split("/");
			const localId = reference.includes("/") ? nextSegment : reference;

			if (reference.includes("/") && args.skillsAbove.has(ownerOrPrefix)) {
				throw new Error(
					`${args.document.skillName}: ${rule.fileName} prose references upper-layer rule "${reference}". ${args.document.skillName} 만 쓰는 쪽에서 끊긴다. skill 이름 없이 쓰거나 참조를 지워라.`,
				);
			}

			// tooling 규칙은 stylelint, biome 규칙 이름이 우리 접두사와 겹치므로 ID 해석을 건너뛰고,
			// 본문은 `css/…`처럼 소유 skill을 붙여 가리킵니다.
			if (rule.prefix === "tooling" && !reference.includes("/")) {
				continue;
			}

			if (!args.knownPrefixes.has(localId.split("-")[0] ?? "")) {
				continue;
			}

			const key = reference.includes("/") ? reference : `${args.document.skillName}/${reference}`;

			if (!args.knownIds.has(key)) {
				throw new Error(
					`${args.document.skillName}: ${rule.fileName} prose references unknown rule "${reference}" (owner "${ownerOrPrefix}"). Use an existing rule ID or drop the backticks.`,
				);
			}
		}
	}
};

// ----------------------------------------------------------------------------------------
// 이 skill보다 위 계층인 skill 이름 수집
//
// companion 선언에서 모읍니다. 나를 companion으로 켜는 skill이 위 계층이고 `typescript`는
// 아무도 켜지 않아 가장 아래입니다.
//
// 아래 계층이 위 계층 규칙 ID를 가리키면 아래 계층만 쓰는 프로젝트에서 그 참조가 끊깁니다.
// ----------------------------------------------------------------------------------------
const collectSkillsAbove = async (skillName: string, skillRootDir?: string): Promise<Set<string>> => {
	const parentsBySkill = new Map<string, Set<string>>();

	for (const candidateName of await listSkillNames(skillRootDir)) {
		if (!(await isBuildableSkill(candidateName, skillRootDir))) {
			continue;
		}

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

		if (above.has(parentName)) {
			continue;
		}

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

const validateMetadata = (skillName: string, metadata: SkillMetadata): DependencyDeclaration => {
	const rawMetadata = metadata as unknown as Record<string, unknown>;
	const dependencies = parseDependencyDeclaration(skillName, metadata);

	for (const requiredKey of ["title", "version", "organization", "abstract"] as const) {
		const value = rawMetadata[requiredKey];

		if (typeof value !== "string" || value.trim().length === 0) {
			throw new Error(`${skillName}: metadata.json must include ${requiredKey}.`);
		}
	}

	return dependencies;
};

const validateLocalSkill = async (skillPaths: SkillPaths): Promise<LocalValidationResult> => {
	const document = await readSkillDocument(skillPaths);
	const {metadata, rules, sections} = document;
	const ruleFileNames = await readSkillRuleFileNames(skillPaths);
	const dependencies = validateMetadata(skillPaths.skillName, metadata);
	await assertProgressiveSkillEntrypoint(skillPaths, document);

	if (sections.length === 0) {
		throw new Error(`${skillPaths.skillName}: rules/_sections.md must define at least one section.`);
	}

	// 한국어 제목은 모든 skill에 필요합니다.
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
		const ruleId = toRuleStableId(rule.fileName);

		if (!validPrefixes.has(rule.prefix)) {
			throw new Error(`${skillPaths.skillName}: unknown prefix "${rule.prefix}" in ${rule.fileName}.`);
		}

		if (!rule.title) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "title".`);
		}

		if (!rule.titleKo) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "titleKo".`);
		}

		if (!rule.impact) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "impact".`);
		}

		if (!rule.impactDescription) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "impactDescription".`);
		}

		if (rule.tags.length === 0) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} is missing frontmatter key "tags".`);
		}

		assertValidRoutingIdentifier(ruleId, `${skillPaths.skillName}: ${rule.fileName} stable ID`);
		assertValidRoutingIdentifier(rule.prefix, `${skillPaths.skillName}: ${rule.fileName} section prefix`);

		for (const tag of rule.tags) {
			assertValidRoutingIdentifier(tag, `${skillPaths.skillName}: ${rule.fileName} tag`);
		}

		for (const reviewTarget of rule.reviewWith) {
			assertValidRuleTarget(reviewTarget, `${skillPaths.skillName}: ${rule.fileName}`, "reviewWith");
		}

		for (const requiredTarget of rule.requiresSelected) {
			assertValidRuleTarget(requiredTarget, `${skillPaths.skillName}: ${rule.fileName}`, "requiresSelected");
		}

		assertRoutingCondition(rule.appliesWhen, `${skillPaths.skillName}: ${rule.fileName} appliesWhen`);
		generateRuleContractMarkdown(rule);

		if (new Set(rule.reviewWith).size !== rule.reviewWith.length) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} reviewWith must not contain duplicates.`);
		}

		if (new Set(rule.requiresSelected).size !== rule.requiresSelected.length) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} requiresSelected must not contain duplicates.`);
		}

		if (rule.reviewWith.includes(ruleId) || rule.requiresSelected.includes(ruleId)) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} routing targets must not reference the rule itself.`);
		}

		const overlappingTargets = rule.requiresSelected.filter((target) => rule.reviewWith.includes(target));

		if (overlappingTargets.length > 0) {
			throw new Error(
				`${skillPaths.skillName}: ${rule.fileName} targets must not appear in both requiresSelected and reviewWith: ${overlappingTargets.join(", ")}.`,
			);
		}

		// Correct는 하나 이상 필수이고 Incorrect는 선택입니다. 도구 설정처럼 대비가 뜻이 없는
		// 규칙은 Correct만 둡니다.
		if (!rule.body.includes("**Correct")) {
			throw new Error(`${skillPaths.skillName}: ${rule.fileName} must contain at least one Correct section.`);
		}
	}

	// 파일명 번호 접두사(`NN-MM-`)는 사람용 탐색 표지라서 섹션 번호와 어긋나거나 건너뛰면
	// 표지가 거짓이 됩니다.
	for (const section of sections) {
		const sectionRules = rules.filter((rule) => rule.prefix === section.prefix);
		const numberedOrders: number[] = [];

		for (const rule of sectionRules) {
			const numbered = /^(\d+)-(\d+)-/.exec(rule.fileName);

			if (!numbered) {
				continue;
			}

			if (Number(numbered[1]) !== section.order) {
				throw new Error(`${skillPaths.skillName}: ${rule.fileName} filename section number must match section order ${section.order}.`);
			}

			numberedOrders.push(Number(numbered[2]));
		}

		if (numberedOrders.length === 0) {
			continue;
		}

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

interface ValidateSkillTreeArgs {
	skillPaths: SkillPaths;
	lineage: string[];
	validatedSkillNames: Set<string>;
	documents: Map<string, LoadedSkillDocument>;
	dependenciesBySkill: Map<string, DependencyDeclaration>;
}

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

// ----------------------------------------------------------------------------------------
// 저장소 전체 규칙 stable ID 수집
//
// 산문 참조 검사에 씁니다. 의존성 트리로 좁히면 아래 계층이 위 계층을 알려 주는 배제
// 문장까지 막힙니다.
// ----------------------------------------------------------------------------------------
const collectAllRuleIds = async (skillRootDir?: string): Promise<{ids: Set<string>; prefixes: Set<string>}> => {
	const ids = new Set<string>();
	const prefixes = new Set<string>();

	for (const skillName of await listSkillNames(skillRootDir)) {
		if (!(await isBuildableSkill(skillName, skillRootDir))) {
			continue;
		}

		for (const fileName of await readSkillRuleFileNames(buildSkillPaths(skillName, skillRootDir))) {
			const stableId = toRuleStableId(fileName);
			ids.add(`${skillName}/${stableId}`);
			prefixes.add(stableId.split("-")[0] ?? "");
		}
	}

	return {ids, prefixes};
};

const collectReachableSkillNames = (
	skillName: string,
	dependenciesBySkill: Map<string, DependencyDeclaration>,
	collected: Set<string> = new Set(),
): Set<string> => {
	for (const dependencyName of dependenciesBySkill.get(skillName)?.skillNames ?? []) {
		if (collected.has(dependencyName)) {
			continue;
		}

		collected.add(dependencyName);
		collectReachableSkillNames(dependencyName, dependenciesBySkill, collected);
	}

	return collected;
};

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
						if (!localRuleIds.has(target)) {
							throw new Error(`${skillName}: ${rule.fileName} has unknown ${fieldName} target "${target}".`);
						}

						continue;
					}

					const targetSkillName = target.slice(0, separatorIndex);
					const targetRuleId = target.slice(separatorIndex + 1);

					if (!targetSkillName || !targetRuleId || targetRuleId.includes("/") || !reachableSkillNames.has(targetSkillName)) {
						throw new Error(`${skillName}: ${rule.fileName} has unreachable ${fieldName} target "${target}".`);
					}

					const targetDocument = documents.get(targetSkillName);
					const targetExists = targetDocument?.rules.some((targetRule) => toRuleStableId(targetRule.fileName) === targetRuleId);

					if (!targetExists) {
						throw new Error(`${skillName}: ${rule.fileName} has unknown ${fieldName} target "${target}".`);
					}
				}
			}
		}
	}
};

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
	assertRuleDiscipline(rootResult.document);

	await validateRoutingEvalManifest(skillPaths);

	const dependencyCount = rootResult.dependencies.skillNames.length;
	const dependencySummary = dependencyCount > 0 ? ` plus ${dependencyCount} companion skill(s)` : "";
	console.log(
		`Validated ${skillPaths.skillName}: ${rootResult.ruleCount} local rule files across ${rootResult.sectionCount} sections${dependencySummary}.`,
	);
};
