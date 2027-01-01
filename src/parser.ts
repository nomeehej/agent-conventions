import {readFile, readdir} from "node:fs/promises";
import path from "node:path";

import {assertRealSkillDirectory, buildSkillPaths, isBuildableSkill, isLayeredSkill} from "./config.js";
import {assertMetadataObject, toRuleStableId, parseDependencyDeclaration} from "./dependencies.js";
import {assertProgressiveSkillEntrypoint} from "./progressive.js";
import {parseEntrypointCompanions} from "./layers.js";
import {inlineSnippets} from "./snippets.js";
import type {LoadedSkillDocument, SkillMetadata, SkillPaths, SkillRule, SkillSection} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 frontmatter의 형식
//
// allowedRuleFrontmatterKeys       규칙에 적을 수 있는 키입니다. 목록에 없는 키는 오류로 처리합니다.
// blockListCapableFrontmatterKeys  한 줄의 값과 `- ` 목록을 모두 허용하는 키입니다.
// foldedScalarMarker               여러 줄을 공백 한 칸으로 이어 한 줄로 읽는 YAML의 `>`입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const allowedRuleFrontmatterKeys = new Set([
	"title",
	"titleKo",
	"impact",
	"impactDescription",
	"appliesWhen",
	"requiresSelected",
	"requiredOnCompletion",
	"reviewWith",
	"tags",
	"layer",
	"checkedBy",
	"readWhen",
]);
const blockListCapableFrontmatterKeys = new Set(["appliesWhen"]);
const foldedScalarMarker = /^\s*>-?\s*$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 참과 거짓의 해석
//
// @desc  `true`와 `false`를 불리언으로 변환하며, 키가 없는 경우 거짓을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseBooleanScalar = (value: string | undefined, key: string): boolean => {
	if (value === undefined) return false;
	if (value !== "true" && value !== "false") throw new Error(`Frontmatter key "${key}" must be true or false.`);

	return value === "true";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 한 줄 값의 해석
//
// @desc  양 끝의 공백과 따옴표를 제외한 값을 반환하며, 따옴표의 짝이 맞지 않는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseScalarValue = (rawValueSource: string, key: string): string => {
	const rawValue = rawValueSource.trim();
	const openingQuote = rawValue[0];
	if (openingQuote !== '"' && openingQuote !== "'") return rawValue;
	if (rawValue.length < 2 || rawValue.at(-1) !== openingQuote) throw new Error(`Unmatched quoted scalar for frontmatter key "${key}".`);

	return rawValue.slice(1, -1);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일의 해석
//
// @desc     규칙 파일을 frontmatter와 본문으로 나누어 반환하며, 허용하지 않는 키나 형식인 경우 오류를 발생시킵니다.
// @caution  한 줄의 값과 구분되도록, `- ` 목록은 항목이 하나여도 항목마다 `- `를 붙여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseFrontmatter = (source: string): {frontmatter: Record<string, string>; body: string} => {
	const normalizedSource = source.replace(/\r\n/g, "\n");
	const match = normalizedSource.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	if (!match) throw new Error("Missing or unmatched frontmatter block.");

	const [, frontmatterSource, body] = match;
	const frontmatter: Record<string, string> = {};
	const sourceLines = frontmatterSource.split("\n");

	for (let index = 0; index < sourceLines.length; index += 1) {
		const line = sourceLines[index] ?? "";
		if (line.trim().length === 0) continue;

		const scalarMatch = line.match(/^([A-Za-z][A-Za-z0-9]*):(.*)$/);
		if (!scalarMatch) throw new Error(`Invalid frontmatter line "${line}". Scalar values must stay on one line.`);

		const [, key, rawValueSource] = scalarMatch;
		if (!allowedRuleFrontmatterKeys.has(key)) throw new Error(`Unknown frontmatter key "${key}".`);
		if (Object.hasOwn(frontmatter, key)) throw new Error(`Duplicate frontmatter key "${key}".`);
		if (blockListCapableFrontmatterKeys.has(key) && (rawValueSource ?? "").trim().length === 0) {
			const items: string[] = [];

			while (index + 1 < sourceLines.length && /^\s+-\s+\S/.test(sourceLines[index + 1] ?? "")) {
				index += 1;
				items.push(parseScalarValue((sourceLines[index] ?? "").trim().replace(/^-\s+/, ""), key));
			}

			if (items.length === 0) throw new Error(`Block list frontmatter key "${key}" has no "- " items.`);

			frontmatter[key] = items.map((item) => `- ${item}`).join("\n");
			continue;
		}
		if (rawValueSource !== undefined && foldedScalarMarker.test(rawValueSource)) {
			const foldedLines: string[] = [];

			while (index + 1 < sourceLines.length && /^\s+\S/.test(sourceLines[index + 1] ?? "")) {
				index += 1;
				foldedLines.push((sourceLines[index] ?? "").trim());
			}

			if (foldedLines.length === 0) throw new Error(`Folded frontmatter key "${key}" has no indented continuation lines.`);

			frontmatter[key] = foldedLines.join(" ");
			continue;
		}

		frontmatter[key] = parseScalarValue(rawValueSource, key);
	}

	return {frontmatter, body: body.trimStart()};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 섹션 목록의 해석
//
// @desc        `rules/_sections.md`의 섹션을 해석하여 번호의 순서로 반환합니다.
// @constraint  `Description`은 섹션의 끝까지 읽으므로, 다른 항목은 원본에서 `Description`보다 앞에 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseSections = (source: string): SkillSection[] => {
	const normalizedSource = source.replace(/\r\n/g, "\n");
	const blocks = normalizedSource
		.split(/(?=^## \d+\. )/m)
		.map((block) => block.trim())
		.filter((block) => Boolean(block) && /^## \d+\. /m.test(block));
	if (blocks.length === 0) throw new Error("No sections found in rules/_sections.md.");

	const sections = blocks.map((block) => {
		const headerMatch = block.match(/^## (\d+)\.\s+(.+?)\s+\(([^)]+)\)$/m);
		const impactMatch = block.match(/^\*\*Impact:\*\*\s+(.+)$/m);

		const titleKoMatch = block.match(/^\*\*TitleKo:\*\*\s+(.+)$/m);
		const leadMatch = block.match(/^\*\*Lead:\*\*\s+(.+)$/m);
		const descriptionMatch = block.match(/^\*\*Description:\*\*\s+([\s\S]+)$/m);

		if (!headerMatch) throw new Error(`Invalid section header: ${block.split("\n")[0] ?? block}`);
		if (!impactMatch) throw new Error(`Missing impact for section ${headerMatch[2]}.`);
		if (!descriptionMatch) throw new Error(`Missing description for section ${headerMatch[2]}.`);

		const [, order, title, prefix] = headerMatch;

		const description = descriptionMatch[1].trim().replace(/\s+/g, " ");

		return {
			order: Number(order),
			title,
			titleKo: titleKoMatch === null ? "" : titleKoMatch[1].trim(),
			lead: leadMatch === null ? "" : leadMatch[1].trim(),
			prefix,
			impact: impactMatch[1].trim(),
			description,
		};
	});

	return sections.sort((left, right) => left.order - right.order);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 메타데이터 조회
//
// @desc     `metadata.json`을 읽어 반환하며, 최상위 값이 객체가 아닌 경우 오류를 발생시킵니다.
// @caution  필드의 형식은 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillMetadata = async (skillPaths: SkillPaths): Promise<SkillMetadata> => {
	const metadata: unknown = JSON.parse(await readFile(skillPaths.metadataPath, "utf8"));
	const metadataObject = assertMetadataObject(metadata, skillPaths.skillName);

	return metadataObject as unknown as SkillMetadata;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 섹션 조회
//
// @desc  스킬의 `rules/_sections.md`를 읽어 섹션의 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillSections = async (skillPaths: SkillPaths): Promise<SkillSection[]> =>
	parseSections(await readFile(skillPaths.sectionsPath, "utf8"));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일명의 조회
//
// @desc  스킬의 규칙 파일명을 정렬하여 반환하며, `_`로 시작하는 파일과 `README.md`는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillRuleFileNames = async (skillPaths: SkillPaths): Promise<string[]> =>
	(await readdir(skillPaths.rulesDir))
		.filter((fileName) => fileName.endsWith(".md") && !fileName.startsWith("_") && fileName !== "README.md")
		.sort();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 규칙 조회
//
// @desc  스킬의 모든 규칙을 읽어 반환하며, 본문의 `<<<` 줄은 예제의 코드로 바꿉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillRules = async (skillPaths: SkillPaths): Promise<SkillRule[]> => {
	const ruleFileNames = await readSkillRuleFileNames(skillPaths);
	const rules: SkillRule[] = [];

	for (const ruleFileName of ruleFileNames) {
		const source = await readFile(path.join(skillPaths.rulesDir, ruleFileName), "utf8");
		const {frontmatter, body: rawBody} = parseFrontmatter(source);
		let body: string;

		try {
			body = inlineSnippets(rawBody, skillPaths.rulesDir).body;
		} catch (error) {
			throw new Error(`${skillPaths.skillName}: ${ruleFileName} ${error instanceof Error ? error.message : String(error)}`);
		}

		const prefix = toRuleStableId(ruleFileName).split("-")[0];
		const heading = frontmatter.layer === undefined ? "" : (/^# (.+)$/m.exec(body)?.[1] ?? "");

		rules.push({
			fileName: ruleFileName,
			prefix,
			title: frontmatter.title ?? heading,
			titleKo: frontmatter.titleKo ?? heading,
			impact: frontmatter.impact ?? "",
			impactDescription: frontmatter.impactDescription ?? "",
			tags: splitScalarList(frontmatter.tags),
			...parseAppliesWhen(frontmatter.appliesWhen),
			requiresSelected: splitScalarList(frontmatter.requiresSelected),
			requiredOnCompletion: parseBooleanScalar(frontmatter.requiredOnCompletion, "requiredOnCompletion"),
			reviewWith: splitScalarList(frontmatter.reviewWith),
			body,
			source: rawBody,
			layer: frontmatter.layer,
			checkedBy: frontmatter.checkedBy,
			readWhen: frontmatter.readWhen,
		});
	}

	return rules;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 적용 조건의 해석
//
// @desc  `- ` 목록인 경우, 모든 항목을 이은 문장과 항목의 목록을 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseAppliesWhen = (value: string | undefined): {appliesWhen?: string; appliesWhenBullets: string[]} => {
	if (value === undefined) return {appliesWhenBullets: []};
	if (!value.startsWith("- ")) return {appliesWhen: value, appliesWhenBullets: []};

	const bullets = value.split("\n").map((line) => line.replace(/^- /, ""));

	return {appliesWhen: `${bullets.map((bullet) => bullet.replace(/\.$/, "")).join(". ")}.`, appliesWhenBullets: bullets};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쉼표로 구분한 목록의 해석
//
// @desc  쉼표로 나눈 항목을 반환하며, 값이 없는 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const splitScalarList = (value: string | undefined): string[] =>
	(value ?? "")
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 메타데이터
//
// @desc  `metadata.json` 대신 `SKILL.md`의 앞부분에서 함께 여는 스킬을 읽어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readLayeredMetadata = async (skillPaths: SkillPaths): Promise<SkillMetadata> => {
	const entrypoint = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const companions = parseEntrypointCompanions(entrypoint).map((skill) => ({skill, mode: "required" as const}));

	return {title: skillPaths.skillName, version: "", organization: "", abstract: "", companions, layered: true};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 섹션
//
// @desc  `_sections.md` 대신 규칙 파일명의 번호와 prefix로 만든 섹션을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listLayeredSections = (rules: SkillRule[]): SkillSection[] => {
	const orders = new Map(rules.map((rule) => [rule.prefix, Number(rule.fileName.split("-")[0])]));

	return [...orders]
		.map(([prefix, order]) => ({order, title: prefix, titleKo: prefix, lead: "", prefix, impact: "", description: ""}))
		.sort((left, right) => left.order - right.order);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 문서의 조회
//
// @desc  스킬의 메타데이터, 섹션, 규칙을 읽어 반환하며, companion의 문서는 포함하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillDocument = async (skillPaths: SkillPaths): Promise<LoadedSkillDocument> => {
	await assertRealSkillDirectory(skillPaths);
	const layered = await isLayeredSkill(skillPaths);
	const rules = await readSkillRules(skillPaths);

	return {
		skillName: skillPaths.skillName,
		metadata: layered ? await readLayeredMetadata(skillPaths) : await readSkillMetadata(skillPaths),
		sections: layered ? listLayeredSections(rules) : await readSkillSections(skillPaths),
		rules,
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 중복된 스킬 문서의 제거
//
// @desc  스킬마다 처음 나온 문서만 남겨, 의존하는 순서를 유지한 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const dedupeResolvedSkillDocuments = (documents: LoadedSkillDocument[]): LoadedSkillDocument[] => {
	const seenSkillNames = new Set<string>();

	return documents.filter((document) => {
		if (seenSkillNames.has(document.skillName)) return false;

		seenSkillNames.add(document.skillName);
		return true;
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 재귀 호출에서 재사용하는 문서의 캐시
//
// documentCache          스킬 하나의 문서입니다.
// resolvedDocumentCache  companion까지 의존하는 순서로 나열한 문서입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ResolutionState {
	documentCache: Map<string, LoadedSkillDocument>;
	resolvedDocumentCache: Map<string, LoadedSkillDocument[]>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion을 포함한 문서의 조회
//
// @desc  companion의 문서부터 의존하는 순서로 반환하며, companion이 순환하거나 빌드할 수 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const loadSkillDocuments = async (skillPaths: SkillPaths, lineage: string[], state: ResolutionState): Promise<LoadedSkillDocument[]> => {
	const cachedDocuments = state.resolvedDocumentCache.get(skillPaths.skillName);
	if (cachedDocuments) return cachedDocuments;

	let document = state.documentCache.get(skillPaths.skillName);

	if (!document) {
		document = await readSkillDocument(skillPaths);
		await assertProgressiveSkillEntrypoint(skillPaths, document);
		state.documentCache.set(skillPaths.skillName, document);
	}

	const dependencyDeclaration = parseDependencyDeclaration(skillPaths.skillName, document.metadata);
	const targetSkillRootDir = path.dirname(skillPaths.skillDir);
	const nextLineage = [...lineage, skillPaths.skillName];
	const inheritedDocuments: LoadedSkillDocument[] = [];

	for (const inheritedSkillName of dependencyDeclaration.skillNames) {
		if (nextLineage.includes(inheritedSkillName)) {
			throw new Error(`Circular skill companions detected: ${[...nextLineage, inheritedSkillName].join(" -> ")}.`);
		}

		const buildable = await isBuildableSkill(inheritedSkillName, targetSkillRootDir);
		if (!buildable) throw new Error(`Companion skill "${inheritedSkillName}" referenced by "${skillPaths.skillName}" is not buildable.`);

		const inheritedSkillPaths = buildSkillPaths(inheritedSkillName, targetSkillRootDir);
		const resolvedInheritedDocuments = await loadSkillDocuments(inheritedSkillPaths, nextLineage, state);
		const inheritedRootDocument = resolvedInheritedDocuments.find((resolvedDocument) => resolvedDocument.skillName === inheritedSkillName);
		if (!inheritedRootDocument) throw new Error(`Failed to resolve dependency skill document for "${inheritedSkillName}".`);

		inheritedDocuments.push(...resolvedInheritedDocuments);
	}

	const resolvedDocuments = dedupeResolvedSkillDocuments([...inheritedDocuments, document]);
	state.resolvedDocumentCache.set(skillPaths.skillName, resolvedDocuments);

	return resolvedDocuments;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 의존하는 순서의 문서 조회
//
// @desc  스킬과 모든 companion의 문서를 의존하는 순서로 반환하며, 스킬의 문서는 목록의 끝에 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readResolvedSkillDocuments = async (skillPaths: SkillPaths, lineage: string[] = []): Promise<LoadedSkillDocument[]> =>
	await loadSkillDocuments(skillPaths, lineage, {documentCache: new Map(), resolvedDocumentCache: new Map()});
