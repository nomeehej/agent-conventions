import {existsSync, readdirSync, readFileSync} from "node:fs";
import path from "node:path";

import {packagePaths} from "../config.js";
import {runCommand} from "./command.js";
import type {AddedLines, Finding} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 검사를 실행하는 상수
//
// script_file     검사를 실행할 수 있는 TypeScript 파일입니다.
// style_file      주석과 CSS의 검사가 함께 읽는 스타일시트입니다.
// test_file       테스트 검사를 함께 실행하는 파일입니다.
// numbered_line   번호를 붙인 검사의 `번호 문구 (규칙 파일)` 꼴입니다.
// summary_line    검사의 마지막 줄입니다. 읽은 위반의 수를 이 수와 비교합니다.
// syntax_message  구문 오류로 검사하지 못한 파일의 문구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const script_file = /(?<!\.d)\.(?:ts|tsx|mts|cts)$/;
const style_file = /\.css$/;
const test_file = /\.(?:test|spec)\.[cm]?tsx?$/;
const styled_skills = new Set(["comment", "css"]);
const check_name = /^(\d{2})-(\d{2})\.ts$/;
const finding_line = /^(.+?):(\d+) (.+)$/;
const numbered_line = /^(\d{1,2}\.\d{1,2}) (.*) \([^()]*\.md\)$/;
const summary_line = /^파일 \d+개, 위반 (\d+)개$/m;
const syntax_message = "구문 오류가 있어";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사의 출력을 읽는 입력
//
// files  검사에 전달한 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ParseCheckParams {
	output: string;
	skill: string;
	files: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사의 출력 해석
//
// @desc        검사의 출력에서 전달한 파일의 위반을 읽어 반환합니다.
// @constraint  읽은 수가 마지막 줄의 수와 다르면, 위반을 빠뜨리거나 더한 것이므로 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseCheckOutput = (params: ParseCheckParams): Finding[] => {
	const checked = new Set(params.files);
	const findings = params.output
		.replaceAll("\r", "")
		.split("\n")
		.flatMap((text): Finding[] => {
			const [, file = "", line = "", rest = ""] = finding_line.exec(text) ?? [];
			if (!checked.has(file)) return [];

			const [, number, message = rest] = numbered_line.exec(rest) ?? [];

			return [
				{skill: params.skill, rule: number === undefined ? undefined : `${params.skill} ${number}`, file, line: Number(line), message},
			];
		});
	const total = summary_line.exec(params.output.replaceAll("\r", ""))?.[1];
	if (total === undefined || Number(total) !== findings.length) {
		throw new Error(
			`${params.skill} 검사의 출력을 읽지 못했습니다(읽은 위반 ${findings.length}개, 검사의 위반 ${total ?? "없음"}개):\n${params.output}`,
		);
	}

	return findings;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 스킬을 고르는 입력
//
// files  바꾼 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SelectSkillsParams {
	taskSkills: string[];
	files: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 스킬의 선택
//
// @desc  과제의 스킬에, 스타일시트를 바꾼 경우 css를, 테스트를 바꾼 경우 testing을 더해 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const selectSkills = (params: SelectSkillsParams): string[] => {
	const added = [
		...(params.files.some((file) => style_file.test(file)) ? ["css"] : []),
		...(params.files.some((file) => test_file.test(file)) ? ["testing"] : []),
	];

	return [...new Set([...params.taskSkills, ...added])];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 같은 위반의 제거
//
// @desc  스킬, 규칙, 파일, 줄, 문구가 같은 위반은 하나만 남겨 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const uniqueFindings = (findings: Finding[]): Finding[] => [
	...new Map(
		findings.map((finding) => [[finding.skill, finding.rule, finding.file, finding.line, finding.message].join("\0"), finding]),
	).values(),
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사를 실행하는 입력
//
// folder  검사할 파일이 있는 폴더이며, 검사의 실행 위치입니다.
// files   폴더를 기준으로 한, 검사할 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface CheckFolderParams {
	folder: string;
	skills: string[];
	files: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 폴더의 파일 검사
//
// @desc  스킬마다 번호 없는 검사와 번호를 받는 검사를 모두 실행하여, 같은 위반을 한 번씩 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checkFolder = (params: CheckFolderParams): Finding[] => {
	const findings = params.skills.flatMap((skill) => {
		const script = path.join(packagePaths.skillRootDir, skill, "check.ts");
		const files = params.files.filter((file) => script_file.test(file) || (styled_skills.has(skill) && style_file.test(file)));
		if (!existsSync(script) || files.length === 0) return [];

		const checkDir = path.join(packagePaths.skillRootDir, skill, "check");
		const numbers = (existsSync(checkDir) ? readdirSync(checkDir) : []).flatMap((name) => {
			const [, section, order] = check_name.exec(name) ?? [];

			return section === undefined ? [] : [`${Number(section)}.${Number(order)}`];
		});
		const ruleArgs = numbers.length === 0 ? [] : ["--rule", numbers.join(",")];
		const result = runCommand(process.execPath, [script, ...ruleArgs, ...files], params.folder);
		if (result.status !== 0 && result.status !== 1) throw new Error(`${skill} 검사를 실행하지 못했습니다: ${result.stderr}`);

		return parseCheckOutput({output: result.stdout, skill, files});
	});

	return uniqueFindings(findings);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위반의 비교 키
//
// @desc     스킬, 규칙, 파일, 문구, 지목한 줄의 글로 만든 키를 반환합니다.
// @caution  바꾸기 전과 뒤는 줄 번호가 다르므로, 번호 대신 줄의 글을 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildFindingKeys = (findings: Finding[], folder: string): string[] =>
	findings.map((finding) => {
		const text = readFileSync(path.join(folder, finding.file), "utf8").split("\n")[finding.line - 1] ?? "";

		return [finding.skill, finding.rule, finding.file, finding.message, text.trim()].join("\0");
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바꾼 파일을 검사하는 입력
//
// beforeDir  바꾸기 전의 파일이 있는 폴더입니다.
// afterDir   바꾼 뒤의 파일이 있는 폴더입니다.
// skills     검사할 스킬입니다.
// added      파일마다의 더하거나 바꾼 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RunChecksParams {
	beforeDir: string;
	afterDir: string;
	skills: string[];
	added: AddedLines;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 결과
//
// counted   실행이 만든 위반입니다.
// other     바꾸기 전부터 있던, 바꾸지 않은 줄의 위반입니다. 세지 않고 기록만 남깁니다.
// isBroken  구문 오류로 검사하지 못한 파일이 있는지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CheckResult {
	counted: Finding[];
	other: Finding[];
	isBroken: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바꾼 파일의 검사
//
// @desc        바꾼 파일을 검사하여, 더하거나 바꾼 줄의 위반과 바꾸기 전에는 없던 위반을 반환합니다.
// @constraint  어느 판의 실행이든 같은 기준으로 세도록, 명령을 실행한 저장소의 검사를 사용합니다.
// @caution     주석 상자의 위반은 바꾸지 않은 첫 줄에 나오므로, 줄 번호로만 세면 빠집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runChecks = (params: RunChecksParams): CheckResult => {
	const changed = [...params.added.keys()];
	const findings = checkFolder({folder: params.afterDir, skills: params.skills, files: changed});
	const existing = changed.filter((file) => existsSync(path.join(params.beforeDir, file)));
	const standing = buildFindingKeys(checkFolder({folder: params.beforeDir, skills: params.skills, files: existing}), params.beforeDir);

	const isAdded = (finding: Finding) => params.added.get(finding.file)?.has(finding.line) === true;
	const kept = findings.filter((finding) => !isAdded(finding));
	const keptKeys = buildFindingKeys(kept, params.afterDir);
	const other = kept.filter((_, index) => {
		const key = keptKeys[index];
		const order = keptKeys.slice(0, index).filter((previous) => previous === key).length;

		return order < standing.filter((previous) => previous === key).length;
	});

	return {
		counted: findings.filter((finding) => !other.includes(finding)),
		other,
		isBroken: findings.some((finding) => finding.message.startsWith(syntax_message)),
	};
};
