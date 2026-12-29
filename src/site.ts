import {readFileSync} from "node:fs";
import {copyFile, mkdir, readdir} from "node:fs/promises";
import path from "node:path";

import {slug} from "github-slugger";

import {buildSkillPaths, isBuildableSkill, listSkillNames, siteOutputDir} from "./config.js";
import {replaceGeneratedFiles} from "./generated-files.js";
import {normalizeHeadingTitle, readSkillDocument} from "./parser.js";
import {snippetLinePattern} from "./snippets.js";
import {escapeMarkdownProse, toRuleId, filterRulesForSection} from "./routing.js";
import type {LoadedSkillDocument, SkillCompanion, SkillMetadata, SkillRule, SkillSection} from "./types.js";

const sectionNumberWidth = 2;

// 순서는 `for-humanity.config.ts`의 `navigation`과 같아야 합니다.
const navigationGroups = ["Coding", "Tool"] as const;

type NavigationGroup = (typeof navigationGroups)[number];

// name은 사이드바에 보이는 이름이고 order는 묶음 안의 순서입니다.
interface SitePlacement {
	name: string;
	group: NavigationGroup;
	order: number;
}

const placementBySkillName: Record<string, SitePlacement> = {
	react: {name: "React", group: "Coding", order: 1},
	css: {name: "CSS", group: "Coding", order: 2},
	typescript: {name: "TypeScript", group: "Coding", order: 3},
	comment: {name: "Comment", group: "Coding", order: 4},
	server: {name: "Server", group: "Coding", order: 5},
	testing: {name: "Testing", group: "Coding", order: 6},
	figma: {name: "Figma", group: "Tool", order: 1},
	storybook: {name: "Storybook", group: "Tool", order: 2},
	blueprint: {name: "Blueprint", group: "Tool", order: 3},
};

// `validate.ts`의 산문 참조 검사와 같은 정규식이어야 합니다.
const ruleReferencePattern = /`((?:[a-z][a-z0-9]*\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+){3,})`/g;

// ----------------------------------------------------------------------------------------
// 규칙 하나의 사이트 주소
//
// page     생성 폴더에서 시작하는 경로입니다. `css/02-ownership.md` 꼴입니다.
// anchor   페이지 안의 앵커입니다. `#`은 없습니다.
// number   `2.3` 꼴의 규칙 번호입니다.
// heading  번호를 붙인 제목입니다.
// summary  frontmatter의 `impactDescription`입니다.
// ----------------------------------------------------------------------------------------
interface RuleLocation {
	page: string;
	anchor: string;
	number: string;
	heading: string;
	skill: string;
	summary: string;
}

// path는 생성 폴더에서 시작하는 상대 경로입니다.
export interface SiteFile {
	path: string;
	content: string;
}

// path는 생성 폴더에서 시작하는 상대 경로이고 sourcePath는 원본의 절대 경로입니다.
export interface SiteCopy {
	path: string;
	sourcePath: string;
}

const getPlacement = (skillName: string): SitePlacement => {
	const placement = placementBySkillName[skillName];
	if (!placement) throw new Error(`Skill "${skillName}" has no site placement. Add it to placementBySkillName in site.ts.`);

	return placement;
};

const comparePlacement = (left: LoadedSkillDocument, right: LoadedSkillDocument): number => {
	const leftPlacement = getPlacement(left.skillName);
	const rightPlacement = getPlacement(right.skillName);

	return (
		navigationGroups.indexOf(leftPlacement.group) - navigationGroups.indexOf(rightPlacement.group) ||
		leftPlacement.order - rightPlacement.order
	);
};

// 콜론과 따옴표가 들어가도 YAML이 깨지지 않게 JSON 문자열로 씁니다.
const yamlScalar = (value: string): string => JSON.stringify(value);

// `convention-comment`처럼 적힌 스킬 이름을 그 스킬의 개요로 가는 링크로 바꿉니다.
const linkSkillNames = (text: string): string =>
	text.replace(/`convention-([a-z]+)`/g, (_match, skillName: string) => `[${getPlacement(skillName).name}](${skillName}.md)`);

const sectionLead = (section: SkillSection): string => {
	if (section.lead !== "") return section.lead;

	const firstSentence = section.description.split(/(?<=\.)\s/)[0] ?? section.description;

	return firstSentence.replace(/`/g, "");
};

const overviewLead = (metadata: SkillMetadata): string => {
	const lead = metadata.lead ?? "";

	return lead === "" ? metadata.title : lead;
};

const sectionPagePath = (skillName: string, section: SkillSection): string =>
	`${skillName}/${String(section.order).padStart(sectionNumberWidth, "0")}-${section.prefix}.md`;

const ruleDisplayTitle = (rule: SkillRule): string => rule.titleKo || normalizeHeadingTitle(rule.title);

const sectionDisplayTitle = (section: SkillSection): string => section.titleKo || section.title;

const relativeLink = (fromPage: string, toPage: string, anchor: string): string => {
	if (fromPage === toPage) return `#${anchor}`;

	return `${path.posix.relative(path.posix.dirname(fromPage), toPage)}#${anchor}`;
};

const collectRuleLocations = (documents: LoadedSkillDocument[]): Map<string, RuleLocation> => {
	const locations = new Map<string, RuleLocation>();

	for (const document of documents) {
		for (const section of document.sections) {
			filterRulesForSection(section, document.rules).forEach((rule, index) => {
				const number = `${section.order}.${index + 1}`;
				const heading = `${number} ${ruleDisplayTitle(rule)}`;

				locations.set(`${document.skillName}/${toRuleId(rule)}`, {
					page: sectionPagePath(document.skillName, section),
					// 앵커는 for-humanity가 제목에서 백틱을 떼고 github-slugger로 만드는 값과 같아야 합니다.
					anchor: slug(heading.replace(/`/g, "")),
					number,
					heading,
					skill: document.skillName,
					summary: rule.impactDescription ?? "",
				});
			});
		}
	}

	return locations;
};

// ----------------------------------------------------------------------------------------
// 규칙 하나를 그릴 때 쓰는 값
//
// page      지금 그리는 섹션 페이지입니다. 상대 링크의 기준입니다.
// rulesDir  `<<<` 상대 경로의 기준입니다.
// copies    사이트로 복사할 예제입니다. 키는 사이트의 경로, 값은 본문입니다.
// ----------------------------------------------------------------------------------------
interface RuleRenderContext {
	document: LoadedSkillDocument;
	page: string;
	locations: Map<string, RuleLocation>;
	rulesDir: string;
	copies: Map<string, string>;
}

const findRuleLocation = (reference: string, context: RuleRenderContext): RuleLocation | undefined =>
	context.locations.get(reference.includes("/") ? reference : `${context.document.skillName}/${reference}`);

const skillPrefix = (target: RuleLocation, context: RuleRenderContext): string =>
	target.skill === context.document.skillName ? "" : `${getPlacement(target.skill).name} `;

const renderReference = (reference: string, context: RuleRenderContext): string => {
	const target = findRuleLocation(reference, context);

	return target
		? `[${skillPrefix(target, context)}규칙 ${target.number}](${relativeLink(context.page, target.page, target.anchor)})`
		: `\`${reference}\``;
};

const renderRelated = (rule: SkillRule, context: RuleRenderContext): string[] => {
	const items = [...new Set([...rule.requiresSelected, ...rule.reviewWith])]
		.map((reference) => findRuleLocation(reference, context))
		.filter((target): target is RuleLocation => target !== undefined)
		.map((target) => `- [${skillPrefix(target, context)}${target.heading}](${relativeLink(context.page, target.page, target.anchor)})`);

	return items.length === 0 ? [] : ["", "**함께 보기**", "", ...items];
};

const linkRuleReferences = (lines: string[], context: RuleRenderContext): string[] => {
	let inFence = false;

	return lines.map((line) => {
		if (line.startsWith("```")) {
			inFence = !inFence;
			return line;
		}
		if (inFence) return line;

		return line.replace(ruleReferencePattern, (_match, reference: string) => renderReference(reference, context));
	});
};

// `rule-body.ts`의 examplePattern과 같은 꼴이어야 합니다.
const exampleLabelPattern = /^\*\*(Incorrect|Correct)(?:\s+(\d+))?\s*(?:\((.+)\))?\s*:?\*\*$/;

const exampleCopyDir = "examples";

const notationLinePattern =
	/^\s*(?:\{\/\* \[!code [^\]]+\] \*\/\}|\/\/ \[!code [^\]]+\]|\/\* \[!code [^\]]+\] \*\/|# \[!code [^\]]+\])\s*$/;

// 설명이 붙은 주석은 제목으로 올리지 않고 코드에 남깁니다.
const pathCommentPattern = /^(?:\/\/|#|\/\*)\s*([\w@./-]+\.(?:tsx?|css|m?js|json|md|txt|grit))\s*(?:\*\/)?\s*$/;

// content는 title로 올린 경로 주석을 뺀 본문입니다. 경로 주석이 없으면 title도 없습니다.
interface ExampleCopy {
	content: string;
	title?: string;
}

const readExampleCopy = (sourcePath: string): ExampleCopy => {
	const lines = readFileSync(sourcePath, "utf8").split("\n");
	const first = lines.findIndex((line) => !notationLinePattern.test(line));
	const title = first < 0 ? undefined : pathCommentPattern.exec(lines[first] ?? "")?.[1];
	if (title === undefined) return {content: lines.join("\n")};

	const rest = lines.slice(first + 1);

	while ((rest[0] ?? "").trim() === "") {
		rest.shift();
	}

	return {content: rest.join("\n"), title};
};

const renderExamples = (rule: SkillRule, context: RuleRenderContext): string[] => {
	const lines = rule.source.trim().split("\n");
	const start = lines.findIndex((line) => exampleLabelPattern.test(line));
	if (start < 0) return [];

	const out: string[] = [];
	let tone: "bad" | "good" = "bad";

	for (const line of lines.slice(start)) {
		const label = exampleLabelPattern.exec(line);
		if (label !== null) {
			tone = label[1] === "Incorrect" ? "bad" : "good";
			const description = (label[3] ?? "").trim();

			if (description !== "") out.push(normalizeSummarySentence(description), "");

			continue;
		}

		const snippet = snippetLinePattern.exec(line);
		if (snippet === null) {
			if (line.trim() !== "") out.push(line);

			continue;
		}

		const [, reference = ""] = snippet;
		const sourcePath = path.resolve(context.rulesDir, reference);

		const insideExamples = path.posix.normalize(path.posix.join("rules", reference)).replace(/^examples\//, "");
		const copyPath = `${exampleCopyDir}/${context.document.skillName}/${insideExamples}`;

		const copy = readExampleCopy(sourcePath);
		const title = copy.title === undefined ? "" : ` [${copy.title}]`;

		context.copies.set(copyPath, copy.content);
		out.push(`<<< ${path.posix.relative(path.posix.dirname(context.page), copyPath)} ${tone} line-numbers${title}`, "");
	}

	while (out.length > 0 && (out.at(-1) ?? "").trim() === "") {
		out.pop();
	}

	return out;
};

// normalizeSummarySentence("타입 먼저") → "타입 먼저."
// normalizeSummarySentence("이미 끝.") → "이미 끝."
// normalizeSummarySentence("") → ""
const normalizeSummarySentence = (summary: string): string => (summary === "" || /[.!?]$/.test(summary) ? summary : `${summary}.`);

// 등급, ID, 적용 조건은 에이전트의 인덱스와 contract에만 넣고 사람용 페이지에는 넣지 않습니다.
const renderRule = (rule: SkillRule, context: RuleRenderContext): string => {
	const location = context.locations.get(`${context.document.skillName}/${toRuleId(rule)}`);
	if (!location) throw new Error(`Rule "${rule.title}" has no site location.`);

	const lines = rule.body.trim().split("\n");
	const headingIndex = lines.findIndex((line) => line.startsWith("## "));
	if (headingIndex < 0) throw new Error(`Rule "${rule.title}" is missing its "## " heading.`);

	lines[headingIndex] = `## ${location.heading}`;

	const impactIndex = lines.findIndex((line, index) => index > headingIndex && line.startsWith("**Impact:"));

	if (impactIndex >= 0) lines.splice(impactIndex, 1, ...(location.summary === "" ? [] : [normalizeSummarySentence(location.summary)]));

	const firstExample = lines.findIndex((line) => /^\*\*(?:Incorrect|Correct)\b/.test(line));
	const prose = firstExample < 0 ? lines : lines.slice(0, firstExample);

	while (prose.length > 0 && (prose.at(-1) ?? "").trim() === "") {
		prose.pop();
	}

	return [...linkRuleReferences(prose, context), "", ...renderExamples(rule, context), ...renderRelated(rule, context)].join("\n");
};

interface SectionPageArgs {
	document: LoadedSkillDocument;
	section: SkillSection;
	rules: SkillRule[];
	locations: Map<string, RuleLocation>;
	copies: Map<string, string>;
}

const renderSectionPage = (args: SectionPageArgs): string => {
	const {document, section, rules, locations, copies} = args;
	const placement = getPlacement(document.skillName);
	const page = sectionPagePath(document.skillName, section);
	const context: RuleRenderContext = {document, page, locations, rulesDir: buildSkillPaths(document.skillName).rulesDir, copies};
	const lines = [
		"---",
		`name: ${yamlScalar(`${section.order}. ${sectionDisplayTitle(section)}`)}`,
		`label: ${yamlScalar(sectionLead(section))}`,
		`group: ${placement.group}`,

		// 생성 폴더가 어디에 있어도 같은 skill 개요를 가리키도록 파일 위치에서 시작하는 경로를 씁니다.
		`parent: ../${document.skillName}`,
		`order: ${section.order}`,
		"---",
		"",
		section.description,
		"",
	];

	for (const rule of rules) {
		lines.push(renderRule(rule, context), "");
	}

	return lines.join("\n");
};

const renderCompanion = (companion: SkillCompanion): string => {
	const link = `[${getPlacement(companion.skill).name}](${companion.skill}.md)`;

	if (companion.mode === "required") return `- ${link} 규칙은 항상 함께 봅니다.`;
	if (companion.appliesWhen === undefined) return `- ${link} 규칙은 관련 변경이 있을 때 함께 봅니다.`;

	return `- ${link} 규칙은 다음 변경이 있을 때 함께 봅니다. ${escapeMarkdownProse(companion.appliesWhen)}`;
};

// 저장소를 고치는 사람에게만 필요한 문장이라 사람용 사이트에서는 뺍니다.
const sourceNoteSentence = " 규칙 본문의 정본은 `rules/*.md`입니다.";

const tableCell = (value: string): string => value.replace(/\|/g, "\\|");

// ----------------------------------------------------------------------------------------
// 견본 문서 하나의 사이드바 자리
//
// name, label  frontmatter가 없는 문서에만 씁니다. 있으면 문서의 값을 씁니다.
// parent       사이드바에서 위에 놓일 문서입니다. 생성 폴더에서 시작하는 경로입니다.
// order        같은 부모 아래의 순서입니다.
// ----------------------------------------------------------------------------------------
interface SamplePage {
	name?: string;
	label?: string;
	parent: string;
	order: number;
}

const sampleSkill = "blueprint";
const sampleSiteDir = `${sampleSkill}/sample`;
const sampleEntry = `${sampleSiteDir}/README.md`;
const sampleMaterials = `${sampleSiteDir}/materials/README.md`;
const sampleEntryName = "견본: 쿠폰 관리";

// 섹션 번호보다 뒤에 놓으려고 크게 잡습니다.
const sampleOrder = 100;

// `.yaml`과 `.json`은 사이트에 게시되지 않아 같은 이름의 `.md`를 더 만들어 원문을 보여 줍니다.
const sampleExtensions = [".md", ".yaml", ".json", ".svg", ".png"];
const sampleSnippetExtensions = [".yaml", ".json"];

const samplePages: Record<string, SamplePage> = {
	"README.md": {
		name: sampleEntryName,
		label: "가상의 관리자 콘솔 기능을 blueprint 규칙대로 설계한 설계서 한 벌. 읽는 순서와 검사 명령",
		parent: `${sampleSkill}.md`,
		order: sampleOrder,
	},
	"materials/README.md": {parent: sampleEntry, order: 1},
	"materials/delivery-note-1201.md": {name: "전달문 12-01", label: "기획이 보낸 첫 전달문", parent: sampleMaterials, order: 1},
	"materials/delivery-note-1208.md": {name: "전달문 12-08", label: "Figma 12-08 수정에 붙은 전달문", parent: sampleMaterials, order: 2},
	"materials/openapi-coupons.yaml": {
		name: "openapi-coupons.yaml",
		label: "쿠폰 endpoint 발췌. 상태 변경 endpoint 없음",
		parent: sampleMaterials,
		order: 3,
	},
	"materials/capture-coupons.json": {
		name: "capture-coupons.json",
		label: "BE dev server의 쿠폰 목록 응답 캡처",
		parent: sampleMaterials,
		order: 4,
	},
	"docs/design/project.md": {
		name: "프로젝트 설계서",
		label: "project.md. 화면 목록, 역할, 용어, 상태 전이, 공통 동작, 기준 자료표",
		parent: sampleEntry,
		order: 2,
	},
	"docs/design/coupon-list.md": {
		name: "쿠폰 목록 화면 설계서",
		label: "coupon-list.md. 조건 줄과 쿠폰 표, 미결 질의 둘",
		parent: sampleEntry,
		order: 3,
	},
	"docs/design/coupon-form.md": {
		name: "쿠폰 등록 화면 설계서",
		label: "coupon-form.md. 입력 폼과 저장 동작, 미결 질의 하나",
		parent: sampleEntry,
		order: 4,
	},
};

interface SamplePageRender {
	source: string;
	sitePath: string;
	page: SamplePage;
}

const snippetLinkPattern = /\]\(((?!\w+:)[^)\s]+)\.(?:yaml|json)(#[^)\s]*)?\)/g;

const renderSamplePage = ({source, sitePath, page}: SamplePageRender): string => {
	let inFence = false;
	const lines = source
		.replace(/\r\n/g, "\n")
		.split("\n")
		.map((line) => {
			if (line.startsWith("```")) {
				inFence = !inFence;

				return line;
			}

			return inFence ? line : line.replace(snippetLinkPattern, "]($1.md$2)");
		});
	const relativeParent = path.posix.relative(path.posix.dirname(sitePath), page.parent).replace(/\.md$/, "");
	const keys = [
		`group: ${getPlacement(sampleSkill).group}`,
		`parent: ${relativeParent.startsWith("../") ? relativeParent : `./${relativeParent}`}`,
		`order: ${page.order}`,
	];

	if (lines[0] !== "---") {
		if (page.name === undefined || page.label === undefined) {
			throw new Error(`Sample page "${sitePath}" has no frontmatter, so samplePages needs its name and label.`);
		}

		// 사이트가 name을 제목으로 보여 주므로 본문의 첫 `# 제목`은 뺍니다.
		const body = lines[0]?.startsWith("# ") ? lines.slice(lines[1] === "" ? 2 : 1) : lines;

		return ["---", `name: ${yamlScalar(page.name)}`, `label: ${yamlScalar(page.label)}`, ...keys, "---", "", ...body].join("\n");
	}

	const closing = lines.indexOf("---", 1);
	if (closing < 0) throw new Error(`Sample page "${sitePath}" has a frontmatter that never closes.`);
	if (lines.slice(1, closing).some((line) => /^(?:group|parent|order):/.test(line))) {
		throw new Error(`Sample page "${sitePath}" sets group, parent or order itself. Place it in samplePages instead.`);
	}

	lines.splice(closing, 0, ...keys);

	return lines.join("\n");
};

interface SampleEntry {
	absolutePath: string;
	relativePath: string;
}

const listSampleEntries = async (): Promise<SampleEntry[]> => {
	const sampleDir = path.join(buildSkillPaths(sampleSkill).skillDir, "sample");
	const entries = await readdir(sampleDir, {recursive: true, withFileTypes: true});

	return entries
		.filter((entry) => entry.isFile())
		.map((entry) => {
			const absolutePath = path.join(entry.parentPath, entry.name);

			return {absolutePath, relativePath: path.relative(sampleDir, absolutePath).split(path.sep).join("/")};
		})
		.filter(({relativePath}) => !relativePath.split("/").some((part) => part.startsWith(".")))
		.sort((left, right) => left.relativePath.localeCompare(right.relativePath, "en-US"))
		.map((entry) => {
			if (!sampleExtensions.includes(path.posix.extname(entry.relativePath))) {
				throw new Error(`Sample file "${entry.relativePath}" has an extension outside ${sampleExtensions.join(", ")}.`);
			}

			return entry;
		});
};

const renderSampleEntry = ({absolutePath, relativePath}: SampleEntry): SiteFile[] => {
	const extension = path.posix.extname(relativePath);
	const isSnippet = sampleSnippetExtensions.includes(extension);
	if (extension !== ".md" && !isSnippet) return [];

	const page = samplePages[relativePath];
	if (page === undefined) throw new Error(`Sample file "${relativePath}" has no site placement. Add it to samplePages in site.ts.`);

	const sitePath = `${sampleSiteDir}/${relativePath}`;

	if (!isSnippet) return [{path: sitePath, content: renderSamplePage({source: readFileSync(absolutePath, "utf8"), sitePath, page})}];

	const snippetPath = sitePath.replace(/\.[^.]+$/, ".md");

	return [{path: snippetPath, content: renderSamplePage({source: `<<< ./${path.posix.basename(sitePath)}`, sitePath: snippetPath, page})}];
};

const renderOverviewPage = (document: LoadedSkillDocument, locations: Map<string, RuleLocation>): string => {
	const placement = getPlacement(document.skillName);
	const page = `${document.skillName}.md`;
	const lines = [
		"---",
		`name: ${yamlScalar(placement.name)}`,
		`label: ${yamlScalar(overviewLead(document.metadata))}`,
		`group: ${placement.group}`,
		`order: ${placement.order}`,
		"---",
		"",
		document.metadata.abstract.replace(sourceNoteSentence, ""),
		"",
	];
	const companions = document.metadata.companions ?? [];

	if (document.skillName === sampleSkill) {
		lines.push(
			`완성된 결과는 [${sampleEntryName}](${sampleEntry})에 있습니다. 가상의 관리자 콘솔 기능을 이 규칙대로 쓴 설계서 한 벌입니다.`,
			"",
		);
	}

	if (companions.length > 0) lines.push("## 함께 보는 규칙", "", ...companions.map(renderCompanion), "");

	lines.push("## 규칙", "");

	for (const section of document.sections) {
		const rules = filterRulesForSection(section, document.rules);

		lines.push(`### ${section.order}. ${sectionDisplayTitle(section)}`, "");

		// 규칙이 다른 스킬에 있는 섹션은 페이지 없이 그 스킬을 가리키는 설명만 둡니다.
		if (rules.length === 0) {
			lines.push(linkSkillNames(section.description), "");
			continue;
		}

		const sectionPage = sectionPagePath(document.skillName, section);

		lines.push(`${section.description} [섹션 페이지](${sectionPage})`, "");
		lines.push("| 규칙 | 요지 |", "| --- | --- |");

		for (const rule of rules) {
			const location = locations.get(`${document.skillName}/${toRuleId(rule)}`);
			if (!location) throw new Error(`Rule "${rule.title}" has no site location.`);

			lines.push(`| [${location.heading}](${relativeLink(page, location.page, location.anchor)}) | ${tableCell(location.summary)} |`);
		}

		lines.push("");
	}

	const references = document.metadata.references ?? [];

	if (references.length > 0) lines.push("## 참고 자료", "", ...references.map((reference) => `- ${reference}`), "");

	return lines.join("\n");
};

export const generateSiteFiles = async (): Promise<SiteFile[]> => {
	const documents: LoadedSkillDocument[] = [];

	for (const skillName of await listSkillNames()) {
		if (!(await isBuildableSkill(skillName))) continue;

		documents.push(await readSkillDocument(buildSkillPaths(skillName)));
	}

	documents.sort(comparePlacement);

	const locations = collectRuleLocations(documents);
	const copies = new Map<string, string>();
	const files: SiteFile[] = [];

	for (const document of documents) {
		files.push({path: `${document.skillName}.md`, content: renderOverviewPage(document, locations)});

		for (const section of document.sections) {
			const rules = filterRulesForSection(section, document.rules);
			if (rules.length === 0) continue;

			files.push({
				path: sectionPagePath(document.skillName, section),
				content: renderSectionPage({document, section, rules, locations, copies}),
			});
		}
	}

	// 제약: for-humanity는 문서 폴더 안의 파일만 읽으므로 예제의 복사본도 함께 냅니다.
	for (const [copyPath, content] of [...copies].sort(([left], [right]) => left.localeCompare(right, "en-US"))) {
		files.push({path: copyPath, content});
	}

	files.push(...(await listSampleEntries()).flatMap(renderSampleEntry));

	return files;
};

export const generateSiteCopies = async (): Promise<SiteCopy[]> =>
	(await listSampleEntries())
		.filter(({relativePath}) => path.posix.extname(relativePath) !== ".md")
		.map(({absolutePath, relativePath}) => ({path: `${sampleSiteDir}/${relativePath}`, sourcePath: absolutePath}));

const listSiteFiles = async (): Promise<string[]> => {
	try {
		const entries = await readdir(siteOutputDir, {recursive: true, withFileTypes: true});

		return entries.filter((entry) => entry.isFile()).map((entry) => path.relative(siteOutputDir, path.join(entry.parentPath, entry.name)));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];

		throw error;
	}
};

export const buildSite = async (): Promise<void> => {
	const files = await generateSiteFiles();
	const copies = await generateSiteCopies();
	const targetPaths = new Set([...files, ...copies].map((file) => file.path));
	const stalePaths = (await listSiteFiles()).filter((relativePath) => !targetPaths.has(relativePath));

	for (const directory of new Set([...files, ...copies].map((file) => path.dirname(path.join(siteOutputDir, file.path))))) {
		await mkdir(directory, {recursive: true});
	}

	await replaceGeneratedFiles([
		...files.map((file) => ({targetPath: path.join(siteOutputDir, file.path), content: file.content})),
		...stalePaths.map((relativePath) => ({targetPath: path.join(siteOutputDir, relativePath)})),
	]);

	for (const copy of copies) {
		// 그림이 깨지지 않도록 글로 읽지 않고 파일째 복사합니다.
		await copyFile(copy.sourcePath, path.join(siteOutputDir, copy.path));
	}

	console.log(`Wrote site (${targetPaths.size} files${stalePaths.length > 0 ? `, removed ${stalePaths.length}` : ""})`);
};
