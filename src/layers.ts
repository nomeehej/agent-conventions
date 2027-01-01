import type {LoadedSkillDocument, SkillRule} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 규칙
//
// check                  도구가 전부 확인하는 규칙입니다. `SKILL.md`에 한 줄만 적습니다.
// brief                  요지로 판단하는 규칙입니다.
// full                   조건에 맞는 경우 원문을 읽고 판단하는 규칙입니다.
// gistLanguages          요지 아래의 짧은 예로 읽는 코드 블록의 언어입니다.
// listStartMarker        `SKILL.md`에서 빌드가 규칙 목록을 채우기 시작하는 표시입니다.
// listEndMarker          규칙 목록이 끝나는 표시입니다.
// checkedSectionHeading  검사가 보는 규칙의 제목입니다. 압축 뒤에 잘려도 되도록 마지막에 둡니다.
// maxSkillBodyChars      압축 뒤에 다시 들어오는 5,000토큰에 해당하는 글자 수의 추정값입니다.
// ruleNumberPattern      글에 적은 규칙의 번호이며, 앞의 낱말은 다른 스킬의 이름일 수 있습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const ruleLayers = ["check", "brief", "full"] as const;
export const gistLanguages: ReadonlySet<string> = new Set(["ts", "tsx", "css", "sql", "json", "html"]);
export const listStartMarker = "<!-- rules:start -->";
export const listEndMarker = "<!-- rules:end -->";
export const checkedSectionHeading = "## 검사가 보는 규칙";
export const maxSkillBodyChars = 7000;
const maxGistSentences = 3;
const ruleNumberPattern = /(?<![\w.])(?:([a-z]+) )?(\d{1,2}\.\d{1,2})(?!\w|\.\d)/g;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 요지
//
// lines    제목 아래 첫 문단의 줄입니다.
// example  첫 문단 바로 아래의 코드 블록입니다. 언어는 gistLanguages 가운데 하나입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleGist {
	lines: string[];
	example?: {lang: string; code: string};
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 번호를 확인할 글
//
// knownNumbers  모든 스킬의 규칙 번호입니다. [format: 스킬 N.M]
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ListUnknownRuleNumbersArgs {
	source: string;
	skillName: string;
	skillNames: ReadonlySet<string>;
	knownNumbers: ReadonlySet<string>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 판별
//
// @desc  `SKILL.md`에 규칙 목록의 표시가 있는 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isLayeredEntrypoint = (source: string): boolean => source.includes(listStartMarker) && source.includes(listEndMarker);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함께 여는 스킬의 조회
//
// @desc  `SKILL.md`의 `## 함께 여는 스킬`에 적힌 `convention-<이름>`을 항상 여는 스킬의 이름으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseEntrypointCompanions = (source: string): string[] => {
	const section = /^## 함께 여는 스킬\n([\s\S]*?)(?=^## |^<!-- )/m.exec(source)?.[1] ?? "";

	return [...new Set([...section.matchAll(/`convention-([a-z0-9-]+)`/g)].map((match) => match[1] ?? ""))];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 요지의 추출
//
// @desc  제목 아래 첫 문단과, 그 문단 바로 아래에 있는 짧은 예의 코드 블록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseRuleGist = (body: string): RuleGist => {
	const lines = body.split("\n");
	let index = lines.findIndex((line) => line.startsWith("# ")) + 1;

	while (index < lines.length && (lines[index] ?? "").trim() === "") {
		index += 1;
	}

	const gist: string[] = [];

	while (index < lines.length && (lines[index] ?? "").trim() !== "" && !/^(#|\||- |```|\*\*)/.test(lines[index] ?? "")) {
		gist.push(lines[index] ?? "");
		index += 1;
	}
	while (index < lines.length && (lines[index] ?? "").trim() === "") {
		index += 1;
	}

	const lang = /^```([a-z]+)$/.exec(lines[index] ?? "")?.[1] ?? "";
	if (!gistLanguages.has(lang)) return {lines: gist};

	const end = lines.indexOf("```", index + 1);

	return {lines: gist, example: {lang, code: lines.slice(index + 1, end).join("\n")}};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 층에 맞지 않는 항목의 조회
//
// @desc        층이나 요지가 없거나, 층에 쓰지 않는 항목이 있는 경우 문구를 반환합니다.
// @constraint  에이전트가 원문을 열지 않아도 알 수 있도록, 층과 관계없이 요지를 요구합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectLayerViolations = (rule: SkillRule): string[] => {
	const removedKeys = [
		rule.impact && "impact",
		rule.impactDescription && "impactDescription",
		rule.appliesWhen && "appliesWhen",
		rule.tags.length > 0 && "tags",
		rule.requiresSelected.length > 0 && "requiresSelected",
		rule.reviewWith.length > 0 && "reviewWith",
		rule.requiredOnCompletion && "requiredOnCompletion",
	].filter(Boolean);
	if (removedKeys.length > 0) return [`a layered rule takes no ${removedKeys.join(", ")}`];
	if (!rule.titleKo) return ['the "# " title is missing'];
	if (rule.layer === undefined) return ['frontmatter key "layer" is missing'];
	if (!ruleLayers.some((layer) => layer === rule.layer)) return [`"layer" must be one of ${ruleLayers.join(", ")}, not "${rule.layer}"`];
	if (rule.layer === "full" && !rule.readWhen) return ['layer "full" needs "readWhen"'];
	if (rule.layer !== "full" && rule.readWhen !== undefined) return ['only layer "full" takes "readWhen"'];
	if (rule.layer === "check" && !rule.checkedBy) return ['layer "check" needs "checkedBy"'];

	const gist = parseRuleGist(rule.body);
	if (gist.lines.length === 0) return ["the first paragraph under the title is missing"];

	const sentences = gist.lines.join(" ").match(/니다\./g)?.length ?? 0;
	if (sentences > maxGistSentences) return [`the first paragraph has ${sentences} sentences, more than ${maxGistSentences}`];

	return [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 층 확인
//
// @desc  두 층 스킬은 모든 규칙의 층과 요지를 확인하며, 아닌 스킬은 층의 항목이 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRuleLayers = (document: LoadedSkillDocument): void => {
	const failures = document.rules.flatMap((rule) => {
		if (document.metadata.layered) return collectLayerViolations(rule).map((violation) => `  ${rule.fileName}: ${violation}`);

		const hasLayerKey = [rule.layer, rule.checkedBy, rule.readWhen].some((value) => value !== undefined);

		return hasLayerKey ? [`  ${rule.fileName}: layer keys need the rule list markers in SKILL.md`] : [];
	});
	if (failures.length > 0) throw new Error(`${document.skillName}: rule layer 위반 ${failures.length}건\n${failures.join("\n")}`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 번호
//
// @desc  파일명 `NN-MM-*.md`의 번호를 `N.M`으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toRuleNumber = (fileName: string): string => {
	const [section = "", order = ""] = fileName.split("-");

	return `${Number(section)}.${Number(order)}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 목록의 항목 하나
//
// @desc        번호와 요지를 적고, 원문을 읽을 조건, 확인하는 도구, 짧은 예를 덧붙여 반환합니다.
// @constraint  도구가 전부 확인하는 규칙은 토큰을 아끼도록 요지의 첫 줄과 도구만 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderListItem = (rule: SkillRule): string => {
	const gist = parseRuleGist(rule.body);
	const [first = "", ...rest] = gist.lines;
	const head = `**${toRuleNumber(rule.fileName)}** ${first}`;

	if (rule.layer === "check") return `${head}\n검사: ${rule.checkedBy}`;

	const lines = [head, ...rest];

	if (rule.readWhen) lines.push(`원문: ${rule.readWhen}`);
	if (rule.checkedBy) lines.push(`검사: ${rule.checkedBy}`);

	const text = lines.join("\n");

	return gist.example ? `${text}\n\n\`\`\`${gist.example.lang}\n${gist.example.code}\n\`\`\`` : text;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 목록을 채운 `SKILL.md`
//
// @desc        두 표시 사이를 규칙의 목록으로 바꾼 글을 반환하며, 표시 밖은 그대로 둡니다.
// @constraint  압축 뒤에 잘려도 되도록, 도구가 없는 규칙, 일부를 확인하는 규칙, 전부 확인하는 규칙의 차례로 적습니다.
// @constraint  도구가 확인하는 규칙이 없으면, 읽을 내용이 없는 제목과 안내를 적지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderSkillEntrypoint = (source: string, rules: SkillRule[]): string => {
	const [head = "", afterStart = ""] = source.split(listStartMarker);
	const tail = afterStart.split(listEndMarker)[1] ?? "";
	const judged = rules.filter((rule) => rule.checkedBy === undefined);
	const partlyChecked = rules.filter((rule) => rule.checkedBy !== undefined && rule.layer !== "check");
	const fullyChecked = rules.filter((rule) => rule.layer === "check");
	const checked = [...partlyChecked, ...fullyChecked];
	const checkedIntro = [
		checkedSectionHeading,
		"`검사:`에 적힌 부분만 도구가 확인하므로 나머지는 직접 확인합니다.\n프로젝트에 그 도구가 없으면 전부 직접 확인합니다.",
	];
	const blocks = [
		listStartMarker,
		"## 판단하는 규칙",
		[
			"규칙의 원문은 `rules/NN-MM-*.md`입니다. 1.2는 `rules/01-02-*.md`입니다.",
			"다른 문서가 규칙 ID로 가리키면 `rules/*-<ID>.md`입니다.",
			"`원문:`의 상황이면 그 파일을 예제까지 읽고 고칩니다.",
		].join("\n"),
		...judged.map(renderListItem),
		...(checked.length > 0 ? checkedIntro : []),
		...checked.map(renderListItem),
		listEndMarker,
	];

	return `${head}${blocks.join("\n\n")}${tail}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 번호로 가리킨 규칙의 조회
//
// @desc        코드와 링크 주소를 제외한 글에서, `3.8`이나 `comment 4.1`처럼 적은 번호 가운데 없는 것을 반환합니다.
// @constraint  스킬의 이름이 앞에 없는 번호는 자기 스킬의 번호로 봅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listUnknownRuleNumbers = (args: ListUnknownRuleNumbersArgs): string[] => {
	const prose = args.source
		.replace(/^(`{3,})[\s\S]*?^\1\s*$/gm, "")
		.replace(/`[^`\n]*`/g, (code) => (args.skillNames.has(code.slice(1, -1)) ? code.slice(1, -1) : ""))
		.replace(/\]\([^)]*\)|https?:\/\/\S+/g, "");

	return [...prose.matchAll(ruleNumberPattern)].flatMap((match) => {
		const [, word = "", number = ""] = match;
		const skillName = args.skillNames.has(word) ? word : args.skillName;

		return args.knownNumbers.has(`${skillName} ${number}`) ? [] : [`${skillName} ${number}`];
	});
};
