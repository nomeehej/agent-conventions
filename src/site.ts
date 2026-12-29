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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트 생성의 기준
//
// sectionNumberWidth       섹션 페이지의 파일명에 적는 번호의 자릿수입니다.
// navigationGroups         `for-humanity.config.ts`의 `navigation`과 순서가 같아야 합니다.
// ruleReferencePattern     본문에 적힌 규칙 ID입니다. `validate.ts`의 proseRuleReferencePattern과 같아야 합니다.
// exampleLabelPattern      예시의 라벨입니다. `rule-body.ts`의 examplePattern과 형식이 같아야 합니다.
// notationLinePattern      `[!code …]` 표기만 있는 줄입니다.
// pathCommentPattern       경로만 적힌 주석입니다. 설명이 함께 있는 주석은 코드에 그대로 남깁니다.
// snippetLinkPattern       견본 문서에서 `.yaml`과 `.json` 파일로 연결되는 링크입니다.
// exampleCopyDir           예제의 사본을 두는 폴더입니다. 생성 폴더를 기준으로 합니다.
// sourceNoteSentence       저장소의 기여자에게만 필요하므로 사이트에서 제외하는 문장입니다.
// sampleOrder              섹션의 뒤에 표시되도록, 섹션 번호보다 큰 값으로 정합니다.
// sampleExtensions         견본 폴더에 허용하는 확장자입니다.
// sampleSnippetExtensions  사이트에 게시되지 않으므로, 원문을 표시하는 `.md` 페이지를 함께 만드는 확장자입니다.
// samplePages              견본 문서별 사이드바의 위치입니다. 키는 견본 폴더를 기준으로 하는 경로입니다.
// placementBySkillName     스킬별 사이드바의 위치입니다. 스킬을 추가하는 경우, 여기에도 추가합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sectionNumberWidth = 2;
const navigationGroups = ["Coding", "Tool"] as const;
const ruleReferencePattern = /`((?:[a-z][a-z0-9]*\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+){3,})`/g;
const exampleLabelPattern = /^\*\*(Incorrect|Correct)(?:\s+(\d+))?\s*(?:\((.+)\))?\s*:?\*\*$/;
const notationLinePattern =
	/^\s*(?:\{\/\* \[!code [^\]]+\] \*\/\}|\/\/ \[!code [^\]]+\]|\/\* \[!code [^\]]+\] \*\/|# \[!code [^\]]+\])\s*$/;
const pathCommentPattern = /^(?:\/\/|#|\/\*)\s*([\w@./-]+\.(?:tsx?|css|m?js|json|md|txt|grit))\s*(?:\*\/)?\s*$/;
const snippetLinkPattern = /\]\(((?!\w+:)[^)\s]+)\.(?:yaml|json)(#[^)\s]*)?\)/g;
const exampleCopyDir = "examples";
const sourceNoteSentence = " 규칙 본문의 정본은 `rules/*.md`입니다.";
const sampleSkill = "blueprint";
const sampleSiteDir = `${sampleSkill}/sample`;
const sampleEntry = `${sampleSiteDir}/README.md`;
const sampleMaterials = `${sampleSiteDir}/materials/README.md`;
const sampleEntryName = "견본: 쿠폰 관리";
const sampleOrder = 100;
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

type NavigationGroup = (typeof navigationGroups)[number];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 사이드바 위치
//
// name   사이드바에 표시되는 이름입니다.
// order  같은 group 안의 순서입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SitePlacement {
	name: string;
	group: NavigationGroup;
	order: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 하나의 사이트 주소
//
// page     생성 폴더를 기준으로 하는 섹션 페이지의 경로입니다. [format: css/02-ownership.md]
// anchor   페이지 안의 앵커입니다. `#`은 포함되지 않습니다.
// number   섹션 번호와 규칙 번호입니다. [format: 2.3]
// heading  번호가 포함된 제목입니다.
// summary  규칙의 `impactDescription`입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RuleLocation {
	page: string;
	anchor: string;
	number: string;
	heading: string;
	skill: string;
	summary: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트에 생성할 파일
//
// path  생성 폴더를 기준으로 하는 상대 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SiteFile {
	path: string;
	content: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트에 복사할 파일
//
// path        생성 폴더를 기준으로 하는 상대 경로입니다.
// sourcePath  원본의 절대 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SiteCopy {
	path: string;
	sourcePath: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 사이드바 위치 조회
//
// @desc  스킬의 사이드바 위치를 반환하며, placementBySkillName에 없는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const getPlacement = (skillName: string): SitePlacement => {
	const placement = placementBySkillName[skillName];
	if (!placement) throw new Error(`Skill "${skillName}" has no site placement. Add it to placementBySkillName in site.ts.`);

	return placement;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이드바 순서의 비교
//
// @desc  두 스킬을 group의 순서와 group 안의 순서로 비교하며, 정렬 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const comparePlacement = (left: LoadedSkillDocument, right: LoadedSkillDocument): number => {
	const leftPlacement = getPlacement(left.skillName);
	const rightPlacement = getPlacement(right.skillName);

	return (
		navigationGroups.indexOf(leftPlacement.group) - navigationGroups.indexOf(rightPlacement.group) ||
		leftPlacement.order - rightPlacement.order
	);
};

const yamlScalar = (value: string): string => JSON.stringify(value);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 이름의 링크 변환
//
// @desc  `convention-comment`처럼 적힌 스킬의 이름을 그 스킬의 개요로 연결되는 링크로 바꾸어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const linkSkillNames = (text: string): string =>
	text.replace(/`convention-([a-z]+)`/g, (_match, skillName: string) => `[${getPlacement(skillName).name}](${skillName}.md)`);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 섹션 페이지의 첫 문단 조회
//
// @desc  섹션의 lead를 반환하며, lead가 없는 경우 설명의 첫 문장을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sectionLead = (section: SkillSection): string => {
	if (section.lead !== "") return section.lead;

	const firstSentence = section.description.split(/(?<=\.)\s/)[0] ?? section.description;

	return firstSentence.replace(/`/g, "");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 개요의 첫 문단 조회
//
// @desc  메타데이터의 lead를 반환하며, lead가 없는 경우 제목을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const overviewLead = (metadata: SkillMetadata): string => {
	const lead = metadata.lead ?? "";

	return lead === "" ? metadata.title : lead;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 섹션 페이지의 경로 조회
//
// @desc  스킬의 이름, 섹션의 번호, prefix를 이어, 생성 폴더를 기준으로 하는 경로를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sectionPagePath = (skillName: string, section: SkillSection): string =>
	`${skillName}/${String(section.order).padStart(sectionNumberWidth, "0")}-${section.prefix}.md`;

const ruleDisplayTitle = (rule: SkillRule): string => rule.titleKo || normalizeHeadingTitle(rule.title);

const sectionDisplayTitle = (section: SkillSection): string => section.titleKo || section.title;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 페이지 사이의 링크 생성
//
// @desc  두 페이지의 경로에 따라 상대 링크를 반환하며, 같은 페이지인 경우 앵커만 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const relativeLink = (fromPage: string, toPage: string, anchor: string): string => {
	if (fromPage === toPage) return `#${anchor}`;

	return `${path.posix.relative(path.posix.dirname(fromPage), toPage)}#${anchor}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 규칙의 주소 조회
//
// @desc        규칙마다 페이지, 번호, 앵커를 계산하며, `스킬/규칙 ID`를 키로 하는 목록을 반환합니다.
// @constraint  앵커는 for-humanity의 앵커와 같아야 하므로, 제목에서 백틱을 제거하고 github-slugger로 변환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectRuleLocations = (documents: LoadedSkillDocument[]): Map<string, RuleLocation> => {
	const locations = new Map<string, RuleLocation>();

	for (const document of documents) {
		for (const section of document.sections) {
			filterRulesForSection(section, document.rules).forEach((rule, index) => {
				const number = `${section.order}.${index + 1}`;
				const heading = `${number} ${ruleDisplayTitle(rule)}`;

				locations.set(`${document.skillName}/${toRuleId(rule)}`, {
					page: sectionPagePath(document.skillName, section),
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙을 렌더링하는 데 필요한 값
//
// page       렌더링 중인 섹션 페이지입니다. 상대 링크의 기준으로 사용됩니다.
// locations  규칙별 사이트 주소입니다. 키는 `스킬/규칙 ID`입니다.
// rulesDir   `<<<` 줄의 상대 경로를 계산하는 기준 폴더입니다.
// copies     사이트에 복사할 예제입니다. 키는 사이트의 경로이며, 값은 본문입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RuleRenderContext {
	document: LoadedSkillDocument;
	page: string;
	locations: Map<string, RuleLocation>;
	rulesDir: string;
	copies: Map<string, string>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 주소 조회
//
// @desc  규칙 참조의 사이트 주소를 반환하며, 스킬의 이름이 없는 참조는 현재 스킬의 규칙으로 찾습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRuleLocation = (reference: string, context: RuleRenderContext): RuleLocation | undefined =>
	context.locations.get(reference.includes("/") ? reference : `${context.document.skillName}/${reference}`);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 링크 앞의 스킬 이름 조회
//
// @desc  규칙이 다른 스킬에 있는 경우 그 스킬의 이름을 반환하며, 같은 스킬에 있는 경우 빈 문자열을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const skillPrefix = (target: RuleLocation, context: RuleRenderContext): string =>
	target.skill === context.document.skillName ? "" : `${getPlacement(target.skill).name} `;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 참조의 렌더링
//
// @desc  규칙 ID를 규칙 번호가 표시되는 링크로 바꾸어 반환하며, 없는 규칙인 경우 코드 스팬으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderReference = (reference: string, context: RuleRenderContext): string => {
	const target = findRuleLocation(reference, context);

	return target
		? `[${skillPrefix(target, context)}규칙 ${target.number}](${relativeLink(context.page, target.page, target.anchor)})`
		: `\`${reference}\``;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함께 보기의 렌더링
//
// @desc  `requiresSelected`와 `reviewWith`의 규칙을 링크의 목록으로 반환하며, 규칙이 없는 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderRelated = (rule: SkillRule, context: RuleRenderContext): string[] => {
	const items = [...new Set([...rule.requiresSelected, ...rule.reviewWith])]
		.map((reference) => findRuleLocation(reference, context))
		.filter((target): target is RuleLocation => target !== undefined)
		.map((target) => `- [${skillPrefix(target, context)}${target.heading}](${relativeLink(context.page, target.page, target.anchor)})`);

	return items.length === 0 ? [] : ["", "**함께 보기**", "", ...items];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 본문에 적힌 규칙 ID의 링크 변환
//
// @desc  코드 펜스 밖에 적힌 규칙 ID를 링크로 바꾸어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트에 복사할 예제
//
// content  title로 옮긴 경로 주석을 제외한 본문입니다.
// title    코드 블록의 제목으로 표시되는 경로입니다. 경로 주석이 없는 경우, 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ExampleCopy {
	content: string;
	title?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 복사할 예제의 조회
//
// @desc  예제 파일을 읽어 반환하며, 줄 표기를 제외한 첫 줄이 경로 주석인 경우 그 경로를 제목으로 옮깁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예시의 렌더링
//
// @desc  예시의 라벨을 문장으로, `<<<` 줄을 사이트의 형식으로 바꾸어 반환하며, 예제의 사본을 context의 copies에 추가합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

const normalizeSummarySentence = (summary: string): string => (summary === "" || /[.!?]$/.test(summary) ? summary : `${summary}.`);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 하나의 렌더링
//
// @desc        규칙의 제목, 요지, 산문, 예시, 함께 보기를 이은 Markdown을 반환합니다.
// @constraint  등급, ID, 적용 조건은 에이전트가 읽는 생성물에만 포함하며, 사이트에는 표시하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 섹션 페이지의 렌더링
//
// @desc        섹션의 설명과 모든 규칙을 이은 페이지를 반환합니다.
// @constraint  생성 폴더의 위치와 관계없이 같은 개요로 연결되도록, `parent`는 페이지를 기준으로 하는 경로로 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// companion 안내의 렌더링
//
// @desc  활성화 방식에 따라 companion의 링크와 안내 문장을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderCompanion = (companion: SkillCompanion): string => {
	const link = `[${getPlacement(companion.skill).name}](${companion.skill}.md)`;

	if (companion.mode === "required") return `- ${link} 규칙은 항상 함께 봅니다.`;
	if (companion.appliesWhen === undefined) return `- ${link} 규칙은 관련 변경이 있을 때 함께 봅니다.`;

	return `- ${link} 규칙은 다음 변경이 있을 때 함께 봅니다. ${escapeMarkdownProse(companion.appliesWhen)}`;
};

const tableCell = (value: string): string => value.replace(/\|/g, "\\|");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 문서의 사이드바 위치
//
// name    사이드바에 표시되는 이름입니다. 문서에 frontmatter가 없는 경우에만 적습니다.
// label   첫 문단으로 표시되는 설명입니다. 문서에 frontmatter가 없는 경우에만 적습니다.
// parent  사이드바에서 상위에 표시되는 문서입니다. 생성 폴더를 기준으로 하는 경로입니다.
// order   상위 문서가 같은 문서 사이의 순서입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SamplePage {
	name?: string;
	label?: string;
	parent: string;
	order: number;
}

interface SamplePageRender {
	source: string;
	sitePath: string;
	page: SamplePage;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 문서의 렌더링
//
// @desc        견본 문서의 frontmatter에 사이드바의 위치를 추가하며, `.yaml`과 `.json` 링크를 `.md` 페이지로 바꾸어 반환합니다.
// @constraint  frontmatter의 name이 제목으로 표시되므로, frontmatter가 없는 문서의 첫 `# 제목`은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 폴더의 파일
//
// relativePath  견본 폴더를 기준으로 하는 경로입니다. 운영 체제와 관계없이 `/`로 구분됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SampleEntry {
	absolutePath: string;
	relativePath: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 파일의 목록 조회
//
// @desc  숨김 파일을 제외한 견본 파일을 경로의 순서로 반환하며, 허용하지 않는 확장자가 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 파일의 페이지 생성
//
// @desc  견본 문서를 사이트의 페이지로 변환하며, 그림인 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 개요의 렌더링
//
// @desc        스킬의 설명, companion, 섹션별 규칙의 표, 참고 자료를 이은 페이지를 반환합니다.
// @constraint  규칙이 다른 스킬에 있는 섹션은 페이지가 없으므로, 그 스킬로 연결되는 설명만 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트 페이지의 생성
//
// @desc        모든 스킬의 개요, 섹션 페이지, 예제의 사본, 견본 문서를 경로와 본문의 목록으로 반환합니다.
// @constraint  for-humanity는 문서 폴더 안의 파일만 읽으므로, 예제의 사본도 생성 폴더에 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

	for (const [copyPath, content] of [...copies].sort(([left], [right]) => left.localeCompare(right, "en-US"))) {
		files.push({path: copyPath, content});
	}

	files.push(...(await listSampleEntries()).flatMap(renderSampleEntry));

	return files;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 복사할 견본 파일의 조회
//
// @desc  Markdown을 제외한 견본 파일의 원본 경로와 사이트의 경로를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const generateSiteCopies = async (): Promise<SiteCopy[]> =>
	(await listSampleEntries())
		.filter(({relativePath}) => path.posix.extname(relativePath) !== ".md")
		.map(({absolutePath, relativePath}) => ({path: `${sampleSiteDir}/${relativePath}`, sourcePath: absolutePath}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 폴더의 파일 조회
//
// @desc  생성 폴더에 있는 모든 파일의 상대 경로를 반환하며, 폴더가 없는 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listSiteFiles = async (): Promise<string[]> => {
	try {
		const entries = await readdir(siteOutputDir, {recursive: true, withFileTypes: true});

		return entries.filter((entry) => entry.isFile()).map((entry) => path.relative(siteOutputDir, path.join(entry.parentPath, entry.name)));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];

		throw error;
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트의 생성
//
// @desc     사이트의 모든 파일을 생성 폴더에 저장하며, 더 이상 생성하지 않는 파일은 삭제합니다.
// @caution  그림이 손상되지 않도록, 견본 파일은 문자열로 읽지 않고 파일 그대로 복사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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
		await copyFile(copy.sourcePath, path.join(siteOutputDir, copy.path));
	}

	console.log(`Wrote site (${targetPaths.size} files${stalePaths.length > 0 ? `, removed ${stalePaths.length}` : ""})`);
};
