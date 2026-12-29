import {readFile, readdir} from "node:fs/promises";
import path from "node:path";

import {assertRealSkillDirectory, buildSkillPaths, isBuildableSkill} from "./config.js";
import {assertMetadataObject, toRuleStableId, parseDependencyDeclaration} from "./dependencies.js";
import {assertProgressiveSkillEntrypoint} from "./progressive.js";
import {inlineSnippets} from "./snippets.js";
import type {LoadedSkillDocument, SkillMetadata, SkillPaths, SkillRule, SkillSection} from "./types.js";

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
]);

// ----------------------------------------------------------------------------------------
// block list도 받는 frontmatter 키
//
// 한 줄 scalar 외에 `- ` 항목 block list도 받고 항목은 줄바꿈으로 연결합니다.
// ----------------------------------------------------------------------------------------
const blockListCapableFrontmatterKeys = new Set(["appliesWhen"]);

const parseBooleanScalar = (value: string | undefined, key: string): boolean => {
	if (value === undefined) return false;

	if (value !== "true" && value !== "false") {
		throw new Error(`Frontmatter key "${key}" must be true or false.`);
	}

	return value === "true";
};

const parseScalarValue = (rawValueSource: string, key: string): string => {
	const rawValue = rawValueSource.trim();
	const openingQuote = rawValue[0];

	if (openingQuote !== '"' && openingQuote !== "'") return rawValue;

	if (rawValue.length < 2 || rawValue.at(-1) !== openingQuote) {
		throw new Error(`Unmatched quoted scalar for frontmatter key "${key}".`);
	}

	return rawValue.slice(1, -1);
};

// ----------------------------------------------------------------------------------------
// YAML folded scalar 표기
//
// 여러 줄 값을 공백 한 칸으로 접습니다.
// ----------------------------------------------------------------------------------------
const foldedScalarMarker = /^\s*>-?\s*$/;

export const parseFrontmatter = (source: string): {frontmatter: Record<string, string>; body: string} => {
	const normalizedSource = source.replace(/\r\n/g, "\n");
	const match = normalizedSource.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

	if (!match) {
		throw new Error("Missing or unmatched frontmatter block.");
	}

	const [, frontmatterSource, body] = match;
	const frontmatter: Record<string, string> = {};
	const sourceLines = frontmatterSource.split("\n");

	for (let index = 0; index < sourceLines.length; index += 1) {
		const line = sourceLines[index] ?? "";

		if (line.trim().length === 0) {
			continue;
		}

		const scalarMatch = line.match(/^([A-Za-z][A-Za-z0-9]*):(.*)$/);

		if (!scalarMatch) {
			throw new Error(`Invalid frontmatter line "${line}". Scalar values must stay on one line.`);
		}

		const [, key, rawValueSource] = scalarMatch;

		if (!allowedRuleFrontmatterKeys.has(key)) {
			throw new Error(`Unknown frontmatter key "${key}".`);
		}

		if (Object.hasOwn(frontmatter, key)) {
			throw new Error(`Duplicate frontmatter key "${key}".`);
		}

		// 값 없이 키만 쓴 YAML block list는 이어지는 `- ` 항목을 조건 불렛으로 읽습니다.
		if (blockListCapableFrontmatterKeys.has(key) && (rawValueSource ?? "").trim().length === 0) {
			const items: string[] = [];

			while (index + 1 < sourceLines.length && /^\s+-\s+\S/.test(sourceLines[index + 1] ?? "")) {
				index += 1;
				items.push(parseScalarValue((sourceLines[index] ?? "").trim().replace(/^-\s+/, ""), key));
			}

			if (items.length === 0) {
				throw new Error(`Block list frontmatter key "${key}" has no "- " items.`);
			}

			// 항목이 하나여도 scalar와 구분되도록 `- ` 접두사를 유지합니다.
			frontmatter[key] = items.map((item) => `- ${item}`).join("\n");
			continue;
		}

		// YAML folded scalar는 긴 조건문을 소스에서 여러 줄로 쓰고 값은 한 줄로 접습니다.
		if (rawValueSource !== undefined && foldedScalarMarker.test(rawValueSource)) {
			const foldedLines: string[] = [];

			while (index + 1 < sourceLines.length && /^\s+\S/.test(sourceLines[index + 1] ?? "")) {
				index += 1;
				foldedLines.push((sourceLines[index] ?? "").trim());
			}

			if (foldedLines.length === 0) {
				throw new Error(`Folded frontmatter key "${key}" has no indented continuation lines.`);
			}

			frontmatter[key] = foldedLines.join(" ");
			continue;
		}

		frontmatter[key] = parseScalarValue(rawValueSource, key);
	}

	return {frontmatter, body: body.trimStart()};
};

export const parseSections = (source: string): SkillSection[] => {
	const normalizedSource = source.replace(/\r\n/g, "\n");
	const blocks = normalizedSource
		.split(/(?=^## \d+\. )/m)
		.map((block) => block.trim())
		.filter((block) => Boolean(block) && /^## \d+\. /m.test(block));

	if (blocks.length === 0) {
		throw new Error("No sections found in rules/_sections.md.");
	}

	const sections = blocks.map((block) => {
		const headerMatch = block.match(/^## (\d+)\.\s+(.+?)\s+\(([^)]+)\)$/m);
		const impactMatch = block.match(/^\*\*Impact:\*\*\s+(.+)$/m);

		// Description 정규식이 탐욕적이므로 TitleKo는 반드시 Description 앞에 둡니다.
		const titleKoMatch = block.match(/^\*\*TitleKo:\*\*\s+(.+)$/m);
		const leadMatch = block.match(/^\*\*Lead:\*\*\s+(.+)$/m);
		const descriptionMatch = block.match(/^\*\*Description:\*\*\s+([\s\S]+)$/m);

		if (!headerMatch) {
			throw new Error(`Invalid section header: ${block.split("\n")[0] ?? block}`);
		}

		if (!impactMatch) {
			throw new Error(`Missing impact for section ${headerMatch[2]}.`);
		}

		if (!descriptionMatch) {
			throw new Error(`Missing description for section ${headerMatch[2]}.`);
		}

		const [, order, title, prefix] = headerMatch;

		// description은 소스에서만 여러 줄로 접어 쓰고 값은 한 줄로 폅니다.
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

// ----------------------------------------------------------------------------------------
// 헤딩, 목차 표시용 제목
//
// Markdown 장식을 제거하고 코드 스팬 안은 그대로 둡니다.
//
// normalizeHeadingTitle("**굵게** `a*b*` 제목") → "굵게 `a*b*` 제목"
// ----------------------------------------------------------------------------------------
export const normalizeHeadingTitle = (value: string): string => {
	const codeSpans: string[] = [];
	const placeholderSource = value.replace(/`[^`]+`/g, (match) => {
		codeSpans.push(match);
		return `@@CODE_SPAN_${codeSpans.length - 1}@@`;
	});
	const normalized = placeholderSource
		.replace(/\*\*([^*]+)\*\*/g, "$1")
		.replace(/\*([^*]+)\*/g, "$1")
		.replace(/\s+/g, " ")
		.trim();

	return normalized.replace(/@@CODE_SPAN_(\d+)@@/g, (_, rawIndex: string) => codeSpans[Number(rawIndex)] ?? "");
};

export const readSkillMetadata = async (skillPaths: SkillPaths): Promise<SkillMetadata> => {
	const metadata: unknown = JSON.parse(await readFile(skillPaths.metadataPath, "utf8"));
	const metadataObject = assertMetadataObject(metadata, skillPaths.skillName);

	return metadataObject as unknown as SkillMetadata;
};

export const readSkillSections = async (skillPaths: SkillPaths): Promise<SkillSection[]> =>
	parseSections(await readFile(skillPaths.sectionsPath, "utf8"));

export const readSkillRuleFileNames = async (skillPaths: SkillPaths): Promise<string[]> =>
	(await readdir(skillPaths.rulesDir))
		.filter((fileName) => fileName.endsWith(".md") && !fileName.startsWith("_") && fileName !== "README.md")
		.sort();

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

		// 번호 접두사(`NN-MM-`)를 뗀 stable ID의 첫 토큰이 section 접두사입니다.
		const prefix = toRuleStableId(ruleFileName).split("-")[0];

		rules.push({
			fileName: ruleFileName,
			prefix,
			title: frontmatter.title ?? "",
			titleKo: frontmatter.titleKo ?? "",
			impact: frontmatter.impact ?? "",
			impactDescription: frontmatter.impactDescription ?? "",
			tags: splitScalarList(frontmatter.tags),
			...parseAppliesWhen(frontmatter.appliesWhen),
			requiresSelected: splitScalarList(frontmatter.requiresSelected),
			requiredOnCompletion: parseBooleanScalar(frontmatter.requiredOnCompletion, "requiredOnCompletion"),
			reviewWith: splitScalarList(frontmatter.reviewWith),
			body,
			source: rawBody,
		});
	}

	return rules;
};

// ----------------------------------------------------------------------------------------
// appliesWhen 값 해석
//
// 라우팅용 한 줄 문장과 표시용 불렛 목록으로 나눕니다.
//
//   block list
//      불렛을 마침표로 이어 라우팅 문장을 만듭니다.
//
//   scalar
//      원문을 그대로 라우팅 문장으로 씁니다.
// ----------------------------------------------------------------------------------------
const parseAppliesWhen = (value: string | undefined): {appliesWhen?: string; appliesWhenBullets: string[]} => {
	if (value === undefined) return {appliesWhenBullets: []};
	if (!value.startsWith("- ")) return {appliesWhen: value, appliesWhenBullets: []};

	const bullets = value.split("\n").map((line) => line.replace(/^- /, ""));

	return {appliesWhen: `${bullets.map((bullet) => bullet.replace(/\.$/, "")).join(". ")}.`, appliesWhenBullets: bullets};
};

const splitScalarList = (value: string | undefined): string[] =>
	(value ?? "")
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);

export const readSkillDocument = async (skillPaths: SkillPaths): Promise<LoadedSkillDocument> => {
	await assertRealSkillDirectory(skillPaths);

	return {
		skillName: skillPaths.skillName,
		metadata: await readSkillMetadata(skillPaths),
		sections: await readSkillSections(skillPaths),
		rules: await readSkillRules(skillPaths),
	};
};

const dedupeResolvedSkillDocuments = (documents: LoadedSkillDocument[]): LoadedSkillDocument[] => {
	const seenSkillNames = new Set<string>();

	return documents.filter((document) => {
		if (seenSkillNames.has(document.skillName)) return false;

		seenSkillNames.add(document.skillName);
		return true;
	});
};

// ----------------------------------------------------------------------------------------
// 해석 호출 한 번 안에서 재귀 호출이 공유하는 캐시
//
//   documentCache
//      skill 이름별로 읽은 local 문서입니다.
//
//   resolvedDocumentCache
//      skill 이름별로 의존성까지 정렬을 마친 문서 배열입니다.
// ----------------------------------------------------------------------------------------
interface ResolutionState {
	documentCache: Map<string, LoadedSkillDocument>;
	resolvedDocumentCache: Map<string, LoadedSkillDocument[]>;
}

// ----------------------------------------------------------------------------------------
// 의존성 문서 집합의 재귀 해석
//
// 재귀 호출이 state의 캐시를 공유합니다.
//
//   lineage
//      지금까지 거쳐 온 skill 이름이고 순환 companion을 검출하는 데 씁니다.
// ----------------------------------------------------------------------------------------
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

		if (!buildable) {
			throw new Error(`Companion skill "${inheritedSkillName}" referenced by "${skillPaths.skillName}" is not buildable.`);
		}

		const inheritedSkillPaths = buildSkillPaths(inheritedSkillName, targetSkillRootDir);
		const resolvedInheritedDocuments = await loadSkillDocuments(inheritedSkillPaths, nextLineage, state);
		const inheritedRootDocument = resolvedInheritedDocuments.find((resolvedDocument) => resolvedDocument.skillName === inheritedSkillName);

		if (!inheritedRootDocument) {
			throw new Error(`Failed to resolve dependency skill document for "${inheritedSkillName}".`);
		}

		inheritedDocuments.push(...resolvedInheritedDocuments);
	}

	const resolvedDocuments = dedupeResolvedSkillDocuments([...inheritedDocuments, document]);
	state.resolvedDocumentCache.set(skillPaths.skillName, resolvedDocuments);

	return resolvedDocuments;
};

export const readResolvedSkillDocuments = async (skillPaths: SkillPaths, lineage: string[] = []): Promise<LoadedSkillDocument[]> =>
	await loadSkillDocuments(skillPaths, lineage, {documentCache: new Map(), resolvedDocumentCache: new Map()});
