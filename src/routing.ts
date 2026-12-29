import {createHash} from "node:crypto";

import {assertRoutingCondition, assertValidRoutingIdentifier, assertValidRuleTarget, toRuleStableId} from "./dependencies.js";
import type {LoadedSkillDocument, SkillCompanion, SkillRule, SkillSection} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 생성물의 형식
//
// sectionOrdinalStride       정렬 값에서 섹션 번호에 곱하는 수입니다. 섹션의 규칙 수는 이보다 적어야 합니다.
// rulesIndexRendererVersion  `RULES_INDEX.md`의 형식 번호입니다. Routing digest에 포함됩니다.
// contractRendererVersion    `contracts/*.md`의 형식 번호입니다. Routing digest에 포함됩니다.
// proseFenceLanguage         첫 예시의 라벨보다 앞에 허용하는 코드 펜스의 언어입니다. 흐름도는 산문으로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sectionOrdinalStride = 1_000;
const rulesIndexRendererVersion = 2;
const contractRendererVersion = 4;
const supportedImpactLevels = new Set(["CRITICAL", "HIGH", "MEDIUM"]);
const exampleMarkerPattern = /^ {0,3}\*\*(Incorrect|Correct)(?:\s+\d+)?(?:\s+\(.+\))?:?\*\*[ \t]*$/;
const proseFenceLanguage = "mermaid";
const fencePattern = /^ {0,3}(`{3,}|~{3,})(.*)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문자 코드 순서의 비교
//
// @desc  두 글을 문자 코드의 순서로 비교하며, 실행 환경의 로캘과 관계없이 같은 정렬 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const compareRoutingText = (left: string, right: string): number => {
	if (left < right) return -1;

	return left > right ? 1 : 0;
};
const compareEnglishText = (left: string, right: string): number => left.localeCompare(right, "en-US");

// -----------------------------------------------------------------------------------------------------------------------------------------
// Markdown의 이스케이프
//
// @desc  줄바꿈을 공백으로 바꾸며, 강조, 코드, 링크, HTML, 표의 문법에 쓰는 문자를 이스케이프하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const escapeMarkdownText = (value: string): string => value.replace(/[\r\n]+/g, " ").replace(/([\\`*_[\]()<>!|])/g, "\\$1");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 스팬을 유지하는 이스케이프
//
// @desc     줄바꿈을 공백으로 바꾸며, 코드 스팬 밖의 특수 문자만 이스케이프하여 반환합니다.
// @example  ("`React.*` *굵게*") → "`React.*` \\*굵게\\*"
// @example  ("[글]") → "\\[글\\]"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const escapeMarkdownProse = (value: string): string =>
	value
		.replace(/[\r\n]+/g, " ")
		.split(/(`[^`]*`)/)
		.map((part, index) => (index % 2 === 1 ? part : part.replace(/([\\*_[\]()<>!|])/g, "\\$1")))
		.join("");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 스팬의 생성
//
// @desc  값에 포함된 백틱보다 긴 백틱으로 값을 감싸 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const formatInlineCode = (value: string): string => {
	const normalizedValue = value.replace(/[\r\n]+/g, " ");
	const longestBacktickRun = Math.max(0, ...Array.from(normalizedValue.matchAll(/`+/g), (match) => match[0].length));
	const fence = "`".repeat(longestBacktickRun + 1);
	const needsPadding = /^[ `]|[ `]$/.test(normalizedValue);
	const padding = needsPadding ? " " : "";

	return `${fence}${padding}${normalizedValue}${padding}${fence}`;
};

const encodePathSegment = (value: string): string => encodeURIComponent(value);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 원본의 구성 값
//
// sections    정렬을 마친 섹션의 목록입니다.
// companions  정렬을 마친 companion의 목록입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface CanonicalRoutingSourceArgs {
	document: LoadedSkillDocument;
	sections: SkillSection[];
	companions: SkillCompanion[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 stable ID 조회
//
// @desc  규칙의 파일명에서 번호와 확장자를 제외한 stable ID를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toRuleId = (rule: SkillRule): string => toRuleStableId(rule.fileName);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 정렬 값 계산
//
// @desc  파일명의 섹션 번호와 규칙 번호로 정렬 값을 계산하며, 번호가 없는 규칙은 끝에 정렬되는 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const calculateRuleFileOrder = (rule: SkillRule): number => {
	const numbered = /^(\d+)-(\d+)-/.exec(rule.fileName);

	return numbered ? Number(numbered[1]) * sectionOrdinalStride + Number(numbered[2]) : Number.MAX_SAFE_INTEGER;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 정렬
//
// @desc  규칙 참조를 문자 코드의 순서로 정렬한 새 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const sortRoutingTargets = (targets: string[]): string[] => [...targets].sort(compareRoutingText);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트에 표시할 섹션의 규칙 조회
//
// @desc  섹션에 배정된 규칙을 번호, 제목, stable ID의 순서로 정렬하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const filterRulesForSection = (section: SkillSection, rules: SkillRule[]): SkillRule[] =>
	rules
		.filter((rule) => rule.prefix === section.prefix)
		.sort(
			(left, right) =>
				calculateRuleFileOrder(left) - calculateRuleFileOrder(right) ||
				compareEnglishText(left.title, right.title) ||
				compareEnglishText(toRuleId(left), toRuleId(right)),
		);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성물에 포함할 섹션의 규칙 조회
//
// @desc     섹션에 배정된 규칙을 번호, 제목, stable ID의 순서로 정렬하여 반환하며, 글은 문자 코드로 비교합니다.
// @caution  `RULES_INDEX.md`와 검증에서 함께 사용하므로, 로캘에 따른 비교로 바꾸면 둘의 순서가 달라집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const filterRoutingRulesForSection = (section: SkillSection, rules: SkillRule[]): SkillRule[] =>
	rules
		.filter((rule) => rule.prefix === section.prefix)
		.sort(
			(left, right) =>
				calculateRuleFileOrder(left) - calculateRuleFileOrder(right) ||
				compareRoutingText(left.title, right.title) ||
				compareRoutingText(toRuleId(left), toRuleId(right)),
		);

// -----------------------------------------------------------------------------------------------------------------------------------------
// contract의 줄 정리
//
// @desc  줄 끝의 공백을 제거하며, 강제 줄바꿈을 나타내는 공백 두 칸은 `\`로 바꾸어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const normalizeContractLine = (line: string): string => {
	const hasMarkdownHardBreak = / {2,}$/.test(line);
	const normalizedLine = line.trimEnd();
	if (normalizedLine.length === 0) return "";

	return hasMarkdownHardBreak ? `${normalizedLine}\\` : normalizedLine;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 나뉜 Impact 줄의 결합
//
// @desc  frontmatter의 값과 비교할 수 있도록, 여러 줄로 나누어 적은 Impact 줄을 한 줄로 이어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const joinFoldedImpactDeclaration = (lines: readonly string[]): string[] => {
	const joined: string[] = [];

	for (const line of lines) {
		const previous = joined[joined.length - 1];
		const isOpenImpact = previous !== undefined && /^\s*\*\*Impact:/.test(previous) && !previous.endsWith("**");
		if (isOpenImpact && line.trim().length > 0) {
			joined[joined.length - 1] = `${previous} ${line.trim()}`;
			continue;
		}

		joined.push(line);
	}

	return joined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 본문에서 contract에 포함되는 부분
//
// normativeBody     첫 예시의 라벨 앞에 있는 산문입니다. 제목의 단계는 하나 올립니다.
// firstExamplePair  첫 예시의 라벨부터 첫 Correct 코드의 끝까지입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface NormativeRuleContract {
	normativeBody: string;
	firstExamplePair: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// contract에 포함할 본문의 조회
//
// @desc        규칙의 본문에서 산문과 첫 예시를 읽어 반환하며, 본문의 형식이 맞지 않는 경우 오류를 발생시킵니다.
// @constraint  대비할 코드가 없는 규칙은 Correct만 있으므로, 첫 라벨의 종류는 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readNormativeRuleContract = (rule: SkillRule): NormativeRuleContract => {
	const normalizedBody = rule.body.replace(/\r\n?/g, "\n");
	const lines = normalizedBody.split("\n");
	let activeFenceCharacter: "`" | "~" | undefined;
	let activeFenceLength = 0;
	let activeExampleMarker: "Incorrect" | "Correct" | undefined;
	let activeExampleHasContent = false;
	let currentOffset = 0;
	let incorrectBoundaryOffset: number | undefined;
	let firstExamplePairEndOffset: number | undefined;
	let pendingExampleMarker: "Incorrect" | "Correct" | undefined;
	let correctMarkerFound = false;

	for (const [lineIndex, line] of lines.entries()) {
		const fenceMatch = fencePattern.exec(line);

		if (fenceMatch) {
			const fence = fenceMatch[1];
			const fenceCharacter = fence[0] as "`" | "~";

			if (activeFenceCharacter === undefined) {
				const fenceLanguage = (fenceMatch[2] ?? "").trim();
				if (incorrectBoundaryOffset === undefined && fenceLanguage !== proseFenceLanguage) {
					throw new Error(
						`${toRuleId(rule)}: compact contract must not contain a fenced example before the Incorrect boundary; only a ${proseFenceLanguage} diagram may sit in the prose.`,
					);
				}

				activeExampleMarker = pendingExampleMarker;
				activeExampleHasContent = false;
				pendingExampleMarker = undefined;

				activeFenceCharacter = fenceCharacter;
				activeFenceLength = fence.length;
			} else if (
				fenceCharacter === activeFenceCharacter &&
				fence.length >= activeFenceLength &&
				(fenceMatch[2] ?? "").trim().length === 0
			) {
				if (activeExampleMarker !== undefined && !activeExampleHasContent) {
					throw new Error(`${toRuleId(rule)}: ${activeExampleMarker} fenced example must contain non-whitespace content.`);
				}

				if (activeExampleMarker === "Correct") {
					if (!correctMarkerFound) firstExamplePairEndOffset = currentOffset + line.length;

					correctMarkerFound = true;
				}

				activeFenceCharacter = undefined;
				activeFenceLength = 0;
				activeExampleMarker = undefined;
				activeExampleHasContent = false;
			} else if (activeExampleMarker !== undefined && line.trim().length > 0) {
				activeExampleHasContent = true;
			}
		} else if (activeFenceCharacter === undefined) {
			const marker = exampleMarkerPattern.exec(line);

			if (marker) {
				if (pendingExampleMarker !== undefined) {
					throw new Error(`${toRuleId(rule)}: ${pendingExampleMarker} marker must be followed by a fenced example.`);
				}

				if (incorrectBoundaryOffset === undefined) incorrectBoundaryOffset = currentOffset;

				pendingExampleMarker = marker[1] as "Incorrect" | "Correct";
			} else if (incorrectBoundaryOffset !== undefined && line.trim().length > 0) {
				throw new Error(
					`${toRuleId(rule)}: compact contract has prose after the first Incorrect boundary at body line ${lineIndex + 1}; move normative prose before examples.`,
				);
			}
		} else if (activeExampleMarker !== undefined && line.trim().length > 0) {
			activeExampleHasContent = true;
		}

		currentOffset += line.length + (lineIndex < lines.length - 1 ? 1 : 0);
	}

	if (activeFenceCharacter !== undefined) throw new Error(`${toRuleId(rule)}: full rule body has an unclosed fenced example.`);
	if (pendingExampleMarker !== undefined) {
		throw new Error(`${toRuleId(rule)}: ${pendingExampleMarker} marker must be followed by a fenced example.`);
	}
	if (incorrectBoundaryOffset === undefined) {
		throw new Error(`${toRuleId(rule)}: compact contract requires an anchored Incorrect or Correct example boundary.`);
	}
	if (!correctMarkerFound || firstExamplePairEndOffset === undefined) {
		throw new Error(`${toRuleId(rule)}: full rule body requires at least one fenced Correct example after the first example marker.`);
	}

	const normativeLines = joinFoldedImpactDeclaration(
		normalizedBody.slice(0, incorrectBoundaryOffset).trim().split("\n").map(normalizeContractLine),
	);
	const normativeBody = normativeLines.join("\n");
	const expectedHeading = `## ${rule.title}`;
	const expectedImpact = `**Impact: ${rule.impact} (${rule.impactDescription})**`;
	const headingCount = normativeLines.filter((line) => line.startsWith("## ")).length;
	const impactLines = normativeLines.filter((line) => /^\s*\*\*Impact:/.test(line));
	const guidanceLines = normativeLines.filter(
		(line) => line.trim().length > 0 && line !== expectedHeading && !/^\s*\*\*Impact:/.test(line),
	);

	if (normativeLines[0] !== expectedHeading || headingCount !== 1) {
		throw new Error(`${toRuleId(rule)}: compact contract requires exactly one heading matching frontmatter title.`);
	}
	if (impactLines.length !== 1 || impactLines[0] !== expectedImpact) {
		throw new Error(`${toRuleId(rule)}: compact contract requires exactly one Impact declaration matching frontmatter.`);
	}
	if (guidanceLines.length === 0) {
		throw new Error(`${toRuleId(rule)}: compact contract requires normative guidance before the Incorrect boundary.`);
	}

	return {
		normativeBody: normativeBody.replace(/^## /, "# "),
		firstExamplePair: normalizedBody.slice(incorrectBoundaryOffset, firstExamplePairEndOffset).trim(),
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 contract 생성
//
// @desc  규칙의 산문과 첫 예시를 Markdown으로 반환하며, CRITICAL과 HIGH는 전체 규칙을 읽으라는 안내로 대신합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const generateRuleContractMarkdown = (rule: SkillRule): string => {
	if (!supportedImpactLevels.has(rule.impact)) {
		throw new Error(`${toRuleId(rule)}: unsupported impact level "${rule.impact}"; expected CRITICAL, HIGH, or MEDIUM.`);
	}

	const {normativeBody, firstExamplePair} = readNormativeRuleContract(rule);
	const fullRuleLink = `../rules/${encodePathSegment(rule.fileName)}`;
	const routingMetadata = [
		rule.requiresSelected.length === 0
			? undefined
			: `**Requires selected:** ${sortRoutingTargets(rule.requiresSelected).map(formatInlineCode).join(", ")} (함께 적용)`,
		rule.requiredOnCompletion ? "**Required on completion:** 마무리 시 항상 적용" : undefined,
	]
		.filter((line): line is string => line !== undefined)
		.join("\n\n");
	const routingMetadataBlock = routingMetadata.length === 0 ? "" : `\n\n${routingMetadata}`;
	const fullRuleNotice = (tail: string): string =>
		`# ${escapeMarkdownText(rule.title)}\n\n**Impact: ${rule.impact}**${routingMetadataBlock}\n\n> ${rule.impact} rule: must read the [full rule](${fullRuleLink}) in full, prose and every example, before implementation or review${tail}.\n`;

	if (rule.impact === "CRITICAL") return fullRuleNotice(", and re-check the result against its Correct examples before completion");
	if (rule.impact === "HIGH") return fullRuleNotice("");

	return `${normativeBody}${routingMetadataBlock}\n\n${firstExamplePair}\n\n> 나머지 예시와 예외는 [full rule](${fullRuleLink})에 있습니다.\n`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 섹션의 정렬
//
// @desc  섹션을 번호, 제목, prefix의 순서로 정렬한 새 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sortSections = (sections: SkillSection[]): SkillSection[] =>
	[...sections].sort(
		(left, right) =>
			left.order - right.order || compareRoutingText(left.title, right.title) || compareRoutingText(left.prefix, right.prefix),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성물과 같은 순서의 규칙 ID 조회
//
// @desc  스킬의 모든 규칙 ID를 `RULES_INDEX.md`와 같은 순서로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toCanonicalRoutingRuleIds = (document: LoadedSkillDocument): string[] =>
	sortSections(document.sections).flatMap((section) => filterRoutingRulesForSection(section, document.rules).map(toRuleId));

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion의 정렬
//
// @desc  companion을 이름, mode, 조건의 순서로 정렬한 새 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sortCompanions = (companions: SkillCompanion[]): SkillCompanion[] =>
	[...companions].sort(
		(left, right) =>
			compareRoutingText(left.skill, right.skill) ||
			compareRoutingText(left.mode, right.mode) ||
			compareRoutingText(left.appliesWhen ?? "", right.appliesWhen ?? ""),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 배정 확인
//
// @desc  섹션 하나에 배정되지 않은 규칙이나 형식이 맞지 않는 ID, 태그, 참조가 있는 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertRuleAssignments = (document: LoadedSkillDocument, sections: SkillSection[]): void => {
	assertValidRoutingIdentifier(document.skillName, `${document.skillName}: routing index skill name`);

	for (const section of sections) {
		assertValidRoutingIdentifier(section.prefix, `${document.skillName}: section prefix`);
	}

	const ruleIds = document.rules.map(toRuleId);
	const duplicateRuleId = ruleIds.find((ruleId, index) => ruleIds.indexOf(ruleId) !== index);
	if (duplicateRuleId) throw new Error(`${document.skillName}: duplicate rule stable ID "${duplicateRuleId}" in local rules.`);

	for (const rule of document.rules) {
		if (!rule.fileName.endsWith(".md")) {
			throw new Error(`${document.skillName}: invalid rule filename "${rule.fileName}"; routing rules must use a .md suffix.`);
		}

		assertValidRoutingIdentifier(toRuleId(rule), `${document.skillName}: ${rule.fileName} stable ID`);
		assertValidRoutingIdentifier(rule.prefix, `${document.skillName}: ${rule.fileName} section prefix`);

		for (const tag of rule.tags) {
			assertValidRoutingIdentifier(tag, `${document.skillName}: ${rule.fileName} tag`);
		}

		for (const reviewTarget of rule.reviewWith) {
			assertValidRuleTarget(reviewTarget, `${document.skillName}: ${rule.fileName}`, "reviewWith");
		}

		for (const requiredTarget of rule.requiresSelected) {
			assertValidRuleTarget(requiredTarget, `${document.skillName}: ${rule.fileName}`, "requiresSelected");
		}

		const assignmentCount = sections.filter((section) => section.prefix === rule.prefix).length;
		if (assignmentCount !== 1) {
			throw new Error(
				`${document.skillName}: every local rule must be assigned exactly once; "${toRuleId(rule)}" matched ${assignmentCount} sections.`,
			);
		}

		assertRoutingCondition(rule.appliesWhen, `${document.skillName}: ${rule.fileName} appliesWhen for RULES_INDEX.md`);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 직접 선언한 companion의 확인
//
// @desc  companion의 이름이 식별자의 형식에 맞지 않거나 중복된 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const assertDirectCompanions = (skillName: string, companions: SkillCompanion[]): void => {
	for (const companion of companions) {
		assertValidRoutingIdentifier(companion.skill, `${skillName}: companion routing skill name`);
	}

	const companionNames = companions.map((companion) => companion.skill);
	const duplicateCompanionName = companionNames.find((companionName, index) => companionNames.indexOf(companionName) !== index);
	if (duplicateCompanionName) {
		throw new Error(`${skillName}: duplicate direct companion "${duplicateCompanionName}" in routing index input.`);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라우팅 원본의 직렬화
//
// @desc        라우팅에 사용되는 모든 값을 정해진 순서의 JSON 문자열로 반환합니다.
// @caution     이 문자열의 sha256이 `RULES_INDEX.md`의 Routing digest이므로, 필드나 순서를 바꾸면 모든 digest가 바뀝니다.
// @constraint  titleKo는 사이트에서만 사용하므로 포함하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const createCanonicalRoutingSource = (args: CanonicalRoutingSourceArgs): string => {
	const {document, sections, companions} = args;

	return JSON.stringify({
		skill: document.skillName,
		title: document.metadata.title,
		version: document.metadata.version,
		rulesIndexRendererVersion,
		contractRendererVersion,
		companions: companions.map((companion) => ({skill: companion.skill, mode: companion.mode, appliesWhen: companion.appliesWhen ?? null})),
		sections: sections.map((section) => ({
			order: section.order,
			title: section.title,
			prefix: section.prefix,
			impact: section.impact,
			rules: filterRoutingRulesForSection(section, document.rules).map((rule) => ({
				id: toRuleId(rule),
				bodySha256: createHash("sha256").update(rule.body).digest("hex"),
				title: rule.title,
				impact: rule.impact,
				appliesWhen: rule.appliesWhen,
				requiresSelected: sortRoutingTargets(rule.requiresSelected),
				requiredOnCompletion: rule.requiredOnCompletion,
				reviewWith: sortRoutingTargets(rule.reviewWith),
				tags: [...rule.tags].sort(compareRoutingText),
			})),
		})),
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 번호의 머리글자 조회
//
// @desc  스킬의 이름에서 첫 영문자나 숫자를 대문자로 바꾸어 반환하며, 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toRoutingOrdinalPrefix = (skillName: string): string => {
	const firstAlphanumericCharacter = Array.from(skillName).find((character) => /[A-Za-z0-9]/.test(character));
	if (!firstAlphanumericCharacter) throw new Error(`${skillName}: skill name must contain an alphanumeric character for routing ordinals.`);

	return firstAlphanumericCharacter.toUpperCase();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 번호의 변환
//
// @desc     스킬의 머리글자와 파일명의 번호를 이어 반환하며, 파일명에 번호가 없는 경우 목록의 순서를 사용합니다.
// @example  ("react", "03-02-foo.md", 5) → "R03-02"
// @example  ("react", "foo.md", 5) → "R05"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const formatRoutingOrdinal = (skillName: string, fileName: string, localOrdinal: number): string => {
	const ordinalPrefix = toRoutingOrdinalPrefix(skillName);
	const numberMatch = /^(\d+)-(\d+)-/.exec(fileName);
	if (!numberMatch) return `${ordinalPrefix}${String(localOrdinal).padStart(2, "0")}`;

	const [, sectionNumber, ruleNumber] = numberMatch;

	return `${ordinalPrefix}${sectionNumber}-${ruleNumber}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `RULES_INDEX.md`의 생성
//
// @desc  직접 선언한 companion과 모든 규칙의 적용 조건을 나열한 Markdown을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const generateRulesIndexMarkdown = (document: LoadedSkillDocument, directCompanions: SkillCompanion[]): string => {
	const orderedSections = sortSections(document.sections);
	const orderedCompanions = sortCompanions(directCompanions);
	assertRuleAssignments(document, orderedSections);
	assertDirectCompanions(document.skillName, orderedCompanions);

	const canonicalRoutingSource = createCanonicalRoutingSource({document, sections: orderedSections, companions: orderedCompanions});
	const digest = createHash("sha256").update(canonicalRoutingSource).digest("hex");
	const lines = [
		`# ${escapeMarkdownText(document.metadata.title)} Rule Index`,
		"",
		`- Skill: ${formatInlineCode(document.skillName)}`,
		`- Routing digest: \`sha256:${digest}\``,
	];

	if (orderedCompanions.length > 0) {
		lines.push("", "## Direct Companions", "");

		for (const companion of orderedCompanions) {
			const condition = companion.appliesWhen ? ` · Applies when: ${escapeMarkdownText(companion.appliesWhen)}` : "";
			const companionPathSegment = encodePathSegment(companion.skill);
			lines.push(
				`- ${formatInlineCode(companion.skill)} (${formatInlineCode(companion.mode)})${condition} · [SKILL.md](../${companionPathSegment}/SKILL.md) · [RULES_INDEX.md](../${companionPathSegment}/RULES_INDEX.md)`,
			);
		}
	}

	lines.push("", "## Local Rules", "");
	let localOrdinal = 0;

	for (const section of orderedSections) {
		const rules = filterRoutingRulesForSection(section, document.rules);

		for (const rule of rules) {
			localOrdinal += 1;
			const ordinal = formatRoutingOrdinal(document.skillName, rule.fileName, localOrdinal);
			const reviewWith = rule.reviewWith.length > 0 ? ` | reviewWith: ${sortRoutingTargets(rule.reviewWith).join(", ")}` : "";
			const completionGate = rule.requiredOnCompletion ? " | completionGate" : "";
			lines.push(`- ${ordinal} | ${toRuleId(rule)} | ${escapeMarkdownText(rule.appliesWhen ?? "")}${completionGate}${reviewWith}`);
		}
	}

	return lines.join("\n");
};
