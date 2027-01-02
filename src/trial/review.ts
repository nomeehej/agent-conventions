import {existsSync} from "node:fs";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";

import {buildSkillPaths} from "../config.js";
import {parseRuleGist, toRuleNumber} from "../layers.js";
import {readSkillRules} from "../parser.js";
import {runClaude} from "./command.js";
import type {FileDiff} from "./diff.js";
import type {AddedLines, Finding} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 상수
//
// check_tool  스킬의 검사가 일부를 확인하는 규칙의 표시입니다.
// line_width  리뷰에 보여 주는 줄 번호의 너비입니다.
// rule_name   답에 적힌 규칙의 이름입니다. `04-05`, `-4.5`, 뒤에 붙인 제목도 읽습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const check_tool = "check.ts";
const line_width = 5;
const rule_name = /^(?:convention-)?([a-z]+)[\s:_-]*(\d{1,2})[.-](\d{1,2})/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰할 규칙
//
// id         `typescript 4.3` 꼴의 이름입니다.
// text       첫 리뷰에 보내는 제목과 요지입니다.
// original   판정에 보내는 원문입니다.
// checkedBy  규칙의 일부를 확인하는 도구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ReviewRule {
	id: string;
	text: string;
	original: string;
	checkedBy?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 답
//
// findings  규칙 목록, 바꾼 파일, 더하거나 바꾼 줄에 맞는 위반입니다.
// rejected  그 가운데 하나라도 맞지 않아 세지 않은 항목입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ReviewAnswer {
	findings: Finding[];
	rejected: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰할 규칙의 조회
//
// @desc  스킬마다 검사가 전부 확인하지 않는 규칙의 제목, 요지, 원문을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readReviewRules = async (skills: string[]): Promise<ReviewRule[]> => {
	const groups = await Promise.all(
		skills
			.filter((skill) => existsSync(buildSkillPaths(skill).rulesDir))
			.map(async (skill) => {
				const rules = await readSkillRules(buildSkillPaths(skill));

				return rules
					.filter((rule) => rule.layer !== "check")
					.map((rule) => {
						const gist = parseRuleGist(rule.body);
						const example = gist.example ? [`\`\`\`${gist.example.lang}`, gist.example.code, "```"] : [];

						return {
							id: `${skill} ${toRuleNumber(rule.fileName)}`,
							text: [rule.title, ...gist.lines, ...example].join("\n"),
							original: rule.body,
							checkedBy: rule.checkedBy,
						};
					});
			}),
	);

	return groups.flat();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경의 표시
//
// @desc  파일마다 바꾼 뒤의 줄 번호를 붙인 줄을 반환하며, 더한 줄은 `+`, 지운 줄은 `-`로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderDiff = (files: FileDiff[]): string =>
	files
		.map((file) => {
			const hunks = file.hunks.map((hunk) =>
				hunk.map((entry) => `${String(entry.line ?? "").padStart(line_width)} ${entry.kind} ${entry.text}`).join("\n"),
			);

			return [`### ${file.file}`, "```", hunks.join("\n      ...\n"), "```"].join("\n");
		})
		.join("\n\n");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 도구가 확인하는 부분의 표시
//
// @desc  검사가 일부를 확인하는 규칙 뒤에 붙일 줄을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderPartial = (rule: ReviewRule): string =>
	rule.checkedBy?.includes(check_tool) ? `\n도구가 확인하는 부분: ${rule.checkedBy}` : "";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 도구가 이미 센 위반의 표시
//
// @desc  검사가 센 위반을 한 줄씩 반환하며, 없으면 `없음`을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderCounted = (counted: Finding[]): string => {
	const lines = counted.map((finding) => `- ${finding.rule ?? finding.skill} ${finding.file}:${finding.line} ${finding.message}`);

	return lines.length === 0 ? "없음" : lines.join("\n");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰 요청의 작성
//
// @desc        규칙의 요지, 도구가 이미 센 위반, 줄 번호를 붙인 변경으로 리뷰 요청을 만들어 반환합니다.
// @constraint  리뷰가 판을 알 수 없도록, 스킬의 판과 실행의 이름은 적지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildReviewPrompt = (rules: ReviewRule[], files: FileDiff[], counted: Finding[]): string => {
	const ruleTexts = rules.map((rule) => `## ${rule.id} ${rule.text}${renderPartial(rule)}`);

	return [
		"코드 변경 하나를 아래 규칙으로 검토합니다. 파일을 읽거나 명령을 실행하지 않고 이 글만 봅니다.",
		"",
		"- 이 변경이 더하거나 바꾼 줄(`+`)에서 어긴 규칙만 적습니다. 원래 있던 줄의 잘못은 적지 않습니다.",
		"- 규칙의 글이 직접 말하는 위반만 적습니다. 해석이 갈리는 것은 적지 않습니다.",
		"- 한 규칙을 여러 곳에서 어겼으면 곳마다 하나씩, 같은 곳의 같은 규칙은 한 번만 적습니다.",
		"- `도구가 이미 센 위반`과 `도구가 확인하는 부분`의 `check.ts`가 맡은 위반은 다시 적지 않습니다.",
		"- line은 `+`인 줄의 번호입니다. 빠진 내용이 위반이면, 빠진 곳에 가장 가까운 `+` 줄을 적습니다.",
		"- rule은 규칙 제목 줄의 `스킬 번호`, file은 변경에 적힌 경로를 그대로 적습니다. why는 한 문장입니다.",
		"",
		"# 규칙",
		"",
		ruleTexts.join("\n\n"),
		"",
		"# 도구가 이미 센 위반",
		"",
		renderCounted(counted),
		"",
		"# 변경",
		"",
		renderDiff(files),
		"",
		"# 답",
		"",
		'JSON 하나만 답합니다: {"violations": [{"rule": "typescript 4.3", "file": "src/a.ts", "line": 12, "why": "…"}]}',
	].join("\n");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰 답의 해석
//
// answer  리뷰 모델의 답의 글이나, 형식을 지정해 받은 객체입니다.
// rules   리뷰에 보낸 규칙입니다.
// added   파일마다의 더하거나 바꾼 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ParseReviewParams {
	answer: string | object;
	rules: ReviewRule[];
	added: AddedLines;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 답에 적힌 규칙의 이름
//
// @desc     `04-05`나 `convention-typescript 4.5`처럼 적힌 이름을 `typescript 4.5` 꼴로 반환합니다.
// @example  ("convention-typescript 04-05 뜻") → "typescript 4.5"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readRuleId = (text: unknown): string => {
	const [, skill, section, order] = rule_name.exec(String(text ?? "")) ?? [];

	return `${skill} ${Number(section)}.${Number(order)}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 답 해석
//
// @desc  답의 JSON에서 규칙, 파일, 줄이 맞는 위반을 한 번씩 반환하며, 맞지 않는 항목은 따로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseReviewAnswer = (params: ParseReviewParams): ReviewAnswer => {
	const text = typeof params.answer === "string" ? params.answer : JSON.stringify(params.answer);
	const parsed: {violations?: unknown} = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
	if (!Array.isArray(parsed.violations)) throw new Error("리뷰의 답에 violations 배열이 없습니다.");

	const ids = new Set(params.rules.map((rule) => rule.id));
	const items = parsed.violations.map((item) => {
		const rule = readRuleId(item?.rule);
		const file = String(item?.file ?? "").replace(/^(?:\.\/|after\/)/, "");
		const line = Number(item?.line);
		const isKnown = ids.has(rule) && params.added.get(file)?.has(line) === true;
		if (!isKnown) return {rejected: JSON.stringify(item)};

		return {finding: {skill: rule.split(" ")[0] ?? "", rule, file, line, message: String(item.why ?? "")}};
	});
	const findings = new Map(
		items.flatMap((item) =>
			item.finding ? [[[item.finding.rule, item.finding.file, item.finding.line].join("\0"), item.finding] as const] : [],
		),
	);

	return {findings: [...findings.values()], rejected: items.flatMap((item) => (item.rejected === undefined ? [] : [item.rejected]))};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 겹친 위반을 제거하는 입력
//
// reviewed  리뷰의 위반입니다.
// counted   검사가 센 위반입니다.
// rules     리뷰에 보낸 규칙입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface DropCountedParams {
	reviewed: Finding[];
	counted: Finding[];
	rules: ReviewRule[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사와 겹친 리뷰 위반의 제거
//
// @desc        검사가 센 것과 같은 스킬, 파일, 줄의 리뷰 위반을 제외하여 반환합니다.
// @constraint  검사가 일부를 확인하는 규칙 가운데, 검사가 같은 규칙으로 센 것만 제외합니다.
// @caution     번호 없는 검사의 위반은 규칙을 알 수 없으므로 제외하지 않고, 채점의 표시로 알립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const dropCounted = (params: DropCountedParams): Finding[] => {
	const partial = new Set(params.rules.filter((rule) => rule.checkedBy?.includes(check_tool)).map((rule) => rule.id));

	return params.reviewed.filter(
		(finding) =>
			!params.counted.some(
				(other) =>
					other.file === finding.file &&
					other.line === finding.line &&
					other.skill === finding.skill &&
					partial.has(finding.rule ?? "") &&
					other.rule === finding.rule,
			),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰 모델의 입력
//
// prompt  리뷰 요청입니다.
// model   리뷰 모델입니다.
// schema  답의 형식입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface AskReviewerParams {
	prompt: string;
	model: string;
	schema: object;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰 모델의 답
//
// answer   답의 글이나, 형식을 지정해 받은 객체입니다.
// costUsd  리뷰 한 번의 비용입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ReviewReply {
	answer: string | object;
	costUsd?: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰 모델의 실행
//
// @desc        도구 없이 빈 폴더에서 리뷰 모델을 실행하여 답을 반환합니다.
// @constraint  리뷰 모델이 스킬의 판이나 다른 실행을 읽을 수 없도록, 도구와 설정을 모두 끕니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const askReviewer = async (params: AskReviewerParams): Promise<ReviewReply> => {
	const emptyDir = await mkdtemp(path.join(tmpdir(), "trial-review-"));

	try {
		const args = [
			"-p",
			"--model",
			params.model,
			"--setting-sources",
			"project",
			"--strict-mcp-config",
			"--tools",
			"",
			"--no-session-persistence",
			"--output-format",
			"json",
			"--json-schema",
			JSON.stringify(params.schema),
		];
		const result = await runClaude({args, prompt: params.prompt, cwd: emptyDir});
		if (result.status !== 0) throw new Error(`리뷰 모델을 실행하지 못했습니다: ${result.stderr || result.stdout}`);

		const output = JSON.parse(result.stdout);

		return {answer: output["structured_output"] ?? output.result, costUsd: output["total_cost_usd"]};
	} finally {
		await rm(emptyDir, {recursive: true, force: true});
	}
};
