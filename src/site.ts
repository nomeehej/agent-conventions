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

// ----------------------------------------------------------------------------------------
// 섹션 파일 이름 앞 번호 자릿수
//
// `01-ownership.md`가 그 예다.
// ----------------------------------------------------------------------------------------
const sectionNumberWidth = 2;

// ----------------------------------------------------------------------------------------
// 사이드바 묶음
//
// 순서는 루트 `for-humanity.config.ts`의 `navigation`과 일치해야 한다.
// ----------------------------------------------------------------------------------------
const navigationGroups = ["Coding", "Tool"] as const;

type NavigationGroup = (typeof navigationGroups)[number];

// ----------------------------------------------------------------------------------------
// skill 하나가 사이드바에서 차지하는 자리
//
//   name
//      사이드바에 보이는 짧은 이름이다.
//
//   order
//      묶음 안 순서다.
// ----------------------------------------------------------------------------------------
interface SitePlacement {
	name: string;
	group: NavigationGroup;
	order: number;
}

const placementBySkillName: Record<string, SitePlacement> = {
	react: {name: "React", group: "Coding", order: 1},
	css: {name: "CSS", group: "Coding", order: 2},
	typescript: {name: "TypeScript", group: "Coding", order: 3},
	testing: {name: "Testing", group: "Coding", order: 4},
	figma: {name: "Figma", group: "Tool", order: 1},
	storybook: {name: "Storybook", group: "Tool", order: 2},
	blueprint: {name: "Blueprint", group: "Tool", order: 3},
};

// ----------------------------------------------------------------------------------------
// 본문 백틱 안 규칙 ID 후보
//
// validate의 산문 참조 검사와 같은 기준이다.
// ----------------------------------------------------------------------------------------
const ruleReferencePattern = /`((?:[a-z][a-z0-9]*\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+){3,})`/g;

// ----------------------------------------------------------------------------------------
// 규칙 하나가 사이트에서 사는 페이지와 앵커
//
//   page
//      생성 폴더 기준 페이지 경로이고 `css/02-ownership.md` 꼴이다.
//
//   anchor
//      페이지 안 규칙 헤딩 앵커이고 `#`은 없다.
//
//   number
//      규칙 번호이고 `2.3` 꼴이다.
//
//   heading
//      번호를 붙인 헤딩 본문이다.
//
//   summary
//      사람이 읽는 한 줄 요지이고 frontmatter `impactDescription` 값이다.
// ----------------------------------------------------------------------------------------
interface RuleLocation {
	page: string;
	anchor: string;
	number: string;
	heading: string;
	skill: string;
	summary: string;
}

// ----------------------------------------------------------------------------------------
// 생성할 사이트 파일 하나
//
//   path
//      생성 폴더 기준 상대 경로다.
// ----------------------------------------------------------------------------------------
export interface SiteFile {
	path: string;
	content: string;
}

// ----------------------------------------------------------------------------------------
// 그대로 복사할 사이트 파일 하나
//
//   path
//      생성 폴더 기준 상대 경로다.
//
//   sourcePath
//      원본의 절대 경로이고 그림 같은 바이너리도 깨지지 않게 파일째 복사한다.
// ----------------------------------------------------------------------------------------
export interface SiteCopy {
	path: string;
	sourcePath: string;
}

// ----------------------------------------------------------------------------------------
// skill의 사이드바 자리
//
// 새 skill은 placementBySkillName에 먼저 등록한다.
// ----------------------------------------------------------------------------------------
const getPlacement = (skillName: string): SitePlacement => {
	const placement = placementBySkillName[skillName];

	if (!placement) {
		throw new Error(`Skill "${skillName}" has no site placement. Add it to placementBySkillName in site.ts.`);
	}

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

// ----------------------------------------------------------------------------------------
// YAML frontmatter scalar
//
// 콜론과 따옴표가 들어가도 깨지지 않게 JSON 문자열로 쓴다.
// ----------------------------------------------------------------------------------------
const yamlScalar = (value: string): string => JSON.stringify(value);

// ----------------------------------------------------------------------------------------
// 섹션 페이지의 글머리
//
// `_sections.md`의 Lead가 없으면 description 첫 문장에서 백틱만 뗀 것을 쓴다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 페이지 사이 상대 링크
//
// for-humanity가 사이트 URL로 바꾼다.
// ----------------------------------------------------------------------------------------
const relativeLink = (fromPage: string, toPage: string, anchor: string): string => {
	if (fromPage === toPage) return `#${anchor}`;

	return `${path.posix.relative(path.posix.dirname(fromPage), toPage)}#${anchor}`;
};

// ----------------------------------------------------------------------------------------
// 모든 skill의 규칙별 페이지와 앵커
//
// `skill/id`를 키로 쓴다.
//
// 앵커는 for-humanity가 헤딩 글에 github-slugger를 적용한 값과 같아야 한다. 헤딩에서
// 백틱만 떼면 두 쪽의 입력이 같다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 규칙 하나를 렌더링하는 데 필요한 문맥
//
//   rulesDir
//      규칙 파일이 있는 폴더이고 `<<<` 상대 경로의 기준이다.
//
//   copies
//      사이트로 복사할 예제 파일이고 사이트 경로가 키, 복사본 본문이 값이다.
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

// ----------------------------------------------------------------------------------------
// 산문 속 규칙 ID의 링크
//
// 사람이 읽는 링크로 바꾸고 해석되지 않으면 코드 스팬 그대로 둔다.
//
// `규칙 2.4` 꼴이라 조사가 자연스럽게 붙는다.
// ----------------------------------------------------------------------------------------
const renderReference = (reference: string, context: RuleRenderContext): string => {
	const target = findRuleLocation(reference, context);

	return target
		? `[${skillPrefix(target, context)}규칙 ${target.number}](${relativeLink(context.page, target.page, target.anchor)})`
		: `\`${reference}\``;
};

// ----------------------------------------------------------------------------------------
// 규칙 끝의 함께 보기 목록
//
// 필수 관계와 재검토 관계를 사람에게는 한 목록으로 보인다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 예제 머리말 줄
//
// `rule-body.ts`의 examplePattern과 같은 형태다.
// ----------------------------------------------------------------------------------------
const exampleLabelPattern = /^\*\*(Incorrect|Correct)(?:\s+(\d+))?\s*(?:\((.+)\))?\s*:?\*\*$/;

// ----------------------------------------------------------------------------------------
// 사이트 안 예제 파일 복사본 폴더
//
// 섹션 페이지가 `<<<`로 가리킨다.
// ----------------------------------------------------------------------------------------
const exampleCopyDir = "examples";

// ----------------------------------------------------------------------------------------
// 줄 표기만 있는 주석 줄
//
// 제목으로 올릴 경로 주석 앞에 붙어 있으면 같이 뺀다.
// ----------------------------------------------------------------------------------------
const notationLinePattern =
	/^\s*(?:\{\/\* \[!code [^\]]+\] \*\/\}|\/\/ \[!code [^\]]+\]|\/\* \[!code [^\]]+\] \*\/|# \[!code [^\]]+\])\s*$/;

// ----------------------------------------------------------------------------------------
// 파일 경로만 적은 첫 줄 주석
//
// 설명이 붙은 주석은 코드에 남긴다.
// ----------------------------------------------------------------------------------------
const pathCommentPattern = /^(?:\/\/|#|\/\*)\s*([\w@./-]+\.(?:tsx?|css|m?js|json|md|txt|grit))\s*(?:\*\/)?\s*$/;

// ----------------------------------------------------------------------------------------
// 사이트로 복사할 예제 파일 하나
//
//   content
//      복사본 본문이고 제목으로 올린 경로 주석은 뺀 상태다.
//
//   title
//      제목 띠에 올릴 파일 경로이고 첫 줄이 경로 주석이 아니면 없다.
// ----------------------------------------------------------------------------------------
interface ExampleCopy {
	content: string;
	title?: string;
}

// ----------------------------------------------------------------------------------------
// 예제 파일의 제목 추출
//
// 첫 줄의 경로 주석을 제목으로 올리고 그 앞의 줄 표기 주석도 함께 뺀다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 예제 전부를 설명 한 줄과 `<<<` 줄로 변환
//
// 번호와 Incorrect, Correct 글자는 안 보이고 블록 색이 판정을 말한다.
//
// 원문의 `<<<`가 가리키는 파일을 사이트 폴더로 복사하도록 context.copies에 적는다. 줄 표기
// 주석은 파일 안에 있어 그대로 살아남는다.
// ----------------------------------------------------------------------------------------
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

			if (description !== "") {
				out.push(normalizeSummarySentence(description), "");
			}

			continue;
		}

		const snippet = snippetLinePattern.exec(line);

		if (snippet === null) {
			if (line.trim() !== "") {
				out.push(line);
			}

			continue;
		}

		const [, reference = ""] = snippet;
		const sourcePath = path.resolve(context.rulesDir, reference);

		// rules/ 기준 `../examples/<id>/<file>`을 사이트의 `examples/<skill>/<id>/<file>`로
		// 바꾼다.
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

// ----------------------------------------------------------------------------------------
// 요지를 완결 문장으로
//
// frontmatter의 괄호 설명은 마침표 없이 끝나므로 마침표를 붙인다.
//
// normalizeSummarySentence("타입 먼저") → "타입 먼저."
// normalizeSummarySentence("이미 끝.") → "이미 끝."
// normalizeSummarySentence("") → ""
// ----------------------------------------------------------------------------------------
const normalizeSummarySentence = (summary: string): string => (summary === "" || /[.!?]$/.test(summary) ? summary : `${summary}.`);

// ----------------------------------------------------------------------------------------
// 규칙 본문 하나의 섹션 페이지 조각
//
// 구성은 번호 헤딩, 등급 없는 요지, 사람용 링크, 예제, 함께 보기다.
//
// 등급, 순번, ID, 적용 조건은 에이전트의 인덱스와 계약에만 나가므로 이 페이지에는 싣지
// 않는다.
// ----------------------------------------------------------------------------------------
const renderRule = (rule: SkillRule, context: RuleRenderContext): string => {
	const location = context.locations.get(`${context.document.skillName}/${toRuleId(rule)}`);

	if (!location) {
		throw new Error(`Rule "${rule.title}" has no site location.`);
	}

	const lines = rule.body.trim().split("\n");
	const headingIndex = lines.findIndex((line) => line.startsWith("## "));

	if (headingIndex < 0) {
		throw new Error(`Rule "${rule.title}" is missing its "## " heading.`);
	}

	lines[headingIndex] = `## ${location.heading}`;

	const impactIndex = lines.findIndex((line, index) => index > headingIndex && line.startsWith("**Impact:"));

	if (impactIndex >= 0) {
		// 등급은 빼고 괄호 안 설명만 요지로 남긴다.
		lines.splice(impactIndex, 1, ...(location.summary === "" ? [] : [normalizeSummarySentence(location.summary)]));
	}

	// 산문은 첫 예제 머리말 앞까지이고 예제는 분해한 뒤 다시 그린다.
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

// ----------------------------------------------------------------------------------------
// 섹션 하나가 페이지 하나
//
// 규칙은 `##`이고 규칙 안 소제목은 원문 `###` 그대로 둔다.
// ----------------------------------------------------------------------------------------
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

		// 파일 위치 기준 참조라서 생성 폴더가 어디에 끼워져도 같은 skill 개요를 가리킨다.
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

// ----------------------------------------------------------------------------------------
// 초록 끝의 정본 안내
//
// 저장소를 고치는 사람의 정보라 사람용 사이트에서는 뺀다.
// ----------------------------------------------------------------------------------------
const sourceNoteSentence = " 규칙 본문의 정본은 `rules/*.md`입니다.";

const tableCell = (value: string): string => value.replace(/\|/g, "\\|");

// ----------------------------------------------------------------------------------------
// 견본 문서 한 장의 사이트 자리
//
// 새 견본 문서는 `samplePages`에 먼저 등록한다. 등록 없이 두면 생성이 멈춘다.
//
//   name, label
//      frontmatter가 없는 문서에만 쓴다. 있으면 문서의 값을 따른다.
//
//   parent
//      사이드바에서 위에 걸릴 문서이고 생성 폴더 기준 경로다.
//
//   order
//      같은 부모 아래 순서다.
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
const sampleDesign = `${sampleSiteDir}/docs/design/README.md`;
const sampleDesignNext = `${sampleSiteDir}/docs/design-next/README.md`;
const sampleMaterials = `${sampleSiteDir}/materials/README.md`;
const sampleEntryName = "견본: 쿠폰 관리";

// 섹션 번호보다 뒤에 놓으려고 크게 잡는다.
const sampleOrder = 100;

// 견본 폴더에 둘 수 있는 확장자. `.yaml`과 `.json`은 사이트에 게시되지 않으므로 같은 자리에
// 스니펫 문서를 더 낸다.
const sampleExtensions = [".md", ".yaml", ".json", ".svg", ".png"];
const sampleSnippetExtensions = [".yaml", ".json"];

const samplePages: Record<string, SamplePage> = {
	"README.md": {
		name: sampleEntryName,
		label: "가상의 관리자 콘솔 기능을 blueprint 규칙대로 설계한 문서 한 벌. 읽는 순서와 범례",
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
	"docs/design/README.md": {
		name: "설계 문서",
		label: "docs/design 색인. 개요, 공통 명세, 질의 목록, 화면 설계서, 변경 요청서",
		parent: sampleEntry,
		order: 2,
	},
	"docs/design/overview.md": {parent: sampleDesign, order: 1},
	"docs/design/shared.md": {parent: sampleDesign, order: 2},
	"docs/design/questions.md": {parent: sampleDesign, order: 3},
	"docs/design/screen/coupon-list.md": {parent: sampleDesign, order: 4},
	"docs/design/screen/coupon-form.md": {parent: sampleDesign, order: 5},
	"docs/design/change/261208-figma.md": {parent: sampleDesign, order: 6},
	"docs/design-next/README.md": {
		name: "구조 시안",
		label: "문서 구조를 바꿔 본 비교용 시안. 쿠폰 목록만 바꿈. 질의 카드는 한 곳, 입구는 README, 화면부터 시작",
		parent: sampleEntry,
		order: 3,
	},
	"docs/design-next/questions.md": {parent: sampleDesignNext, order: 1},
	"docs/design-next/screen/coupon-list.md": {parent: sampleDesignNext, order: 2},
};

// ----------------------------------------------------------------------------------------
// 견본 문서 한 장 렌더링
//
// frontmatter가 있으면 `group`, `parent`, `order`만 닫는 줄 앞에 붙이고 없으면 `name`과
// `label`까지 새로 쓴다. `parent`는 문서 기준 상대 경로다.
//
// 코드 블록 밖의 `.yaml`, `.json` 링크는 같은 자리의 `.md` 쪽으로 돌린다. 절대 주소는 건드리지
// 않는다.
// ----------------------------------------------------------------------------------------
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

		return ["---", `name: ${yamlScalar(page.name)}`, `label: ${yamlScalar(page.label)}`, ...keys, "---", "", ...lines].join("\n");
	}

	const closing = lines.indexOf("---", 1);

	if (closing < 0) {
		throw new Error(`Sample page "${sitePath}" has a frontmatter that never closes.`);
	}

	if (lines.slice(1, closing).some((line) => /^(?:group|parent|order):/.test(line))) {
		throw new Error(`Sample page "${sitePath}" sets group, parent or order itself. Place it in samplePages instead.`);
	}

	lines.splice(closing, 0, ...keys);

	return lines.join("\n");
};

// ----------------------------------------------------------------------------------------
// `skill/blueprint/sample/`의 파일 목록
//
// 점으로 시작하는 파일은 건너뛰고 허용하지 않는 확장자는 생성을 멈춘다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 견본 파일 하나가 내는 Markdown 페이지
//
// `.md`는 사이트 키를 더한 페이지 하나, `.yaml`과 `.json`은 스니펫 페이지 하나, 그림은 없다.
// ----------------------------------------------------------------------------------------
const renderSampleEntry = ({absolutePath, relativePath}: SampleEntry): SiteFile[] => {
	const extension = path.posix.extname(relativePath);
	const isSnippet = sampleSnippetExtensions.includes(extension);

	if (extension !== ".md" && !isSnippet) return [];

	const page = samplePages[relativePath];

	if (page === undefined) {
		throw new Error(`Sample file "${relativePath}" has no site placement. Add it to samplePages in site.ts.`);
	}

	const sitePath = `${sampleSiteDir}/${relativePath}`;

	if (!isSnippet) {
		return [{path: sitePath, content: renderSamplePage({source: readFileSync(absolutePath, "utf8"), sitePath, page})}];
	}

	const snippetPath = sitePath.replace(/\.[^.]+$/, ".md");

	return [{path: snippetPath, content: renderSamplePage({source: `<<< ./${path.posix.basename(sitePath)}`, sitePath: snippetPath, page})}];
};

// ----------------------------------------------------------------------------------------
// skill 개요 페이지
//
// 초록, companion, 섹션별 규칙 표를 담는다.
// ----------------------------------------------------------------------------------------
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
			`완성된 결과는 [${sampleEntryName}](${sampleEntry})에 있습니다. 가상의 관리자 콘솔 기능을 이 규칙대로 쓴 설계 문서 한 벌입니다.`,
			"",
		);
	}

	if (companions.length > 0) {
		lines.push("## 함께 보는 규칙", "", ...companions.map(renderCompanion), "");
	}

	lines.push("## 규칙", "");

	for (const section of document.sections) {
		const rules = filterRulesForSection(section, document.rules);

		if (rules.length === 0) {
			continue;
		}

		const sectionPage = sectionPagePath(document.skillName, section);

		lines.push(`### ${section.order}. ${sectionDisplayTitle(section)}`, "");
		lines.push(`${section.description} [섹션 페이지](${sectionPage})`, "");
		lines.push("| 규칙 | 요지 |", "| --- | --- |");

		for (const rule of rules) {
			const location = locations.get(`${document.skillName}/${toRuleId(rule)}`);

			if (!location) {
				throw new Error(`Rule "${rule.title}" has no site location.`);
			}

			lines.push(`| [${location.heading}](${relativeLink(page, location.page, location.anchor)}) | ${tableCell(location.summary)} |`);
		}

		lines.push("");
	}

	const references = document.metadata.references ?? [];

	if (references.length > 0) {
		lines.push("## 참고 자료", "", ...references.map((reference) => `- ${reference}`), "");
	}

	return lines.join("\n");
};

// ----------------------------------------------------------------------------------------
// `skill/` 전체의 for-humanity 텍스트 파일 목록
//
// 규칙 개요와 섹션 페이지, 예제 복사본, 견본 Markdown 페이지다. 그림 같은 복사 대상은
// generateSiteCopies가 낸다. 렌더링만 하고 쓰지는 않는다.
// ----------------------------------------------------------------------------------------
export const generateSiteFiles = async (): Promise<SiteFile[]> => {
	const documents: LoadedSkillDocument[] = [];

	for (const skillName of await listSkillNames()) {
		if (!(await isBuildableSkill(skillName))) {
			continue;
		}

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

			if (rules.length === 0) {
				continue;
			}

			files.push({
				path: sectionPagePath(document.skillName, section),
				content: renderSectionPage({document, section, rules, locations, copies}),
			});
		}
	}

	// for-humanity는 문서 폴더 안의 파일만 읽으므로 예제 파일 복사본을 함께 낸다.
	for (const [copyPath, content] of [...copies].sort(([left], [right]) => left.localeCompare(right, "en-US"))) {
		files.push({path: copyPath, content});
	}

	files.push(...(await listSampleEntries()).flatMap(renderSampleEntry));

	return files;
};

// ----------------------------------------------------------------------------------------
// 견본 폴더에서 그대로 복사할 파일 목록
//
// Markdown 페이지는 generateSiteFiles가 내므로 그림과 `.yaml`, `.json` 원본만 낸다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 생성 폴더 다시 쓰기
//
// 현재 원본 기준으로 다시 쓰고 사라진 섹션의 옛 페이지와 옛 예제 복사본은 지운다. 견본의 그림은
// 바이너리일 수 있어 파일째 복사한다.
// ----------------------------------------------------------------------------------------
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
