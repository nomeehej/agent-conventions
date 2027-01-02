import {existsSync, readdirSync, readFileSync, realpathSync} from "node:fs";
import {dirname, isAbsolute, join, relative, sep} from "node:path";

import {readCheckedFile} from "./parser.ts";
import type {CheckedFile, ParseSync} from "./parser.ts";
import {findProjectRoot, toPathFrom} from "./project.ts";
import {fail_code} from "./report.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사의 상수
//
// rule_number       규칙의 번호입니다. 앞의 수는 섹션이고, 뒤의 수는 섹션 안의 차례입니다.
// check_file        `check/` 폴더에서 규칙 하나의 검사인 파일입니다.
// generated_line    생성된 파일의 머리글입니다. 상자 안의 글에서는 찾지 않습니다.
// generated_folder  코드 생성 도구가 소유한 폴더의 이름입니다. 그 안의 파일은 머리글이 없어도 생성된 파일입니다.
// leading_box       파일의 머리글에 포함된 상자입니다.
//
// @caution  `__generated__`는 Relay, `.gen`은 CDKTF, `generated`는 Prisma Client의 출력 폴더에 쓰는 이름입니다.
// @caution  `__kubb`는 이 저장소의 testing 규칙 예제가 Kubb의 출력 폴더로 정한 이름입니다.
// @caution  `generated`는 사람도 지을 수 있지만, 생성 도구가 가장 흔히 쓰는 이름이므로 넣습니다.
// @caution  `gen`은 출력 폴더로 쓰기도 하지만 사람이 general이나 generation의 줄임으로도 지으므로 넣지 않습니다.
// @caution  `api`, `client`, `types`, `sdk`는 생성 도구의 출력 위치로도 쓰이지만 사람이 짓는 이름이므로 넣지 않습니다.
// @caution  `// @ts-nocheck`는 사람도 적으므로 생성된 파일의 근거가 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const rule_option = "--rule";
const rule_number = /^(\d{1,2})\.(\d{1,2})$/;
const check_file = /^(\d{2})-(\d{2})\.ts$/;
const generated_line =
	/@generated\b|^[\s/*]*(?:code |this (?:file |code |module )?(?:(?:is|was|has been|contains) )?(?:an? )?)?(?:auto[- ]?|automatically )?generated (?:by|from|file|code)\b|\bdo not (?:edit|modify)(?: (?:this file|manually|directly|by hand)|[\s.*/]*$)/im;
const generated_folder = /^(?:__generated__|__kubb|\.gen|generated)$/;
const leading_box = /^[^\S\n]*(?:\/\/|\/\*) ?-{20,}[\s\S]*?\n[^\S\n]*(?:\/\/|\/\*) ?-{20,}.*$/gm;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사의 위반
//
// start    위반이 시작하는 글자의 위치입니다.
// message  고치는 방법과 짧은 예를 적은 한 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Fault {
	start: number;
	message: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 하나의 검사
//
// @desc  `check/NN-MM.ts`가 `findFaults`라는 이름으로 내보내는 함수이며, 파일 하나의 위반을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type RuleCheck = (file: CheckedFile) => Fault[];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행할 규칙
//
// ruleFile  위반에 적는 규칙 파일의 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SelectedRule {
	number: string;
	ruleFile: string;
	findFaults: RuleCheck;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일의 위치
//
// skillDir  실행한 경로에서 만든 스킬 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleLocation {
	skillDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에서 찾은 위반 하나
//
// path  작업 폴더를 기준으로 `/`로 나눈 경로입니다.
// rule  위반을 찾은 규칙입니다. 구문 오류로 읽지 못한 파일에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleFault<Rule extends SelectedRule = SelectedRule> {
	path: string;
	line: number;
	message: string;
	rule?: Rule;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성된 파일인지 판정할 파일
//
// path    폴더를 확인할 파일의 경로입니다.
// source  머리글을 확인할 파일의 내용이며, BOM은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SourceFile {
	path: CheckedFile["path"];
	source: CheckedFile["source"];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성된 파일의 판정
//
// @desc     파일이 생성 도구의 폴더에 있거나 머리글의 주석에 생성된 파일이라는 글이 있는 경우, 참을 반환합니다.
// @caution  프로젝트 밖의 폴더 이름으로 파일이 빠지지 않도록, 프로젝트 루트 안에 있는 파일의 폴더만 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isGenerated = (file: SourceFile): boolean => {
	const real = realpathSync(file.path);
	const local = toPathFrom({folder: findProjectRoot(real), path: real});
	const folders = isAbsolute(local) || local.startsWith("../") ? [] : local.split("/").slice(0, -1);
	if (folders.some((folder) => generated_folder.test(folder))) return true;

	const [head = ""] = /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/.*))*/.exec(file.source) ?? [];

	return generated_line.test(head.replace(leading_box, ""));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 번호의 파일 이름 변환
//
// @desc     번호의 두 수를 두 자리로 맞춘, 규칙 파일과 검사 파일의 앞부분을 반환합니다.
// @example  ("3.8") → "03-08"
// -----------------------------------------------------------------------------------------------------------------------------------------
const toFileStem = (number: string): string =>
	number
		.split(".")
		.map((part) => part.padStart(2, "0"))
		.join("-");

// -----------------------------------------------------------------------------------------------------------------------------------------
// `--rule` 인자의 분리
//
// @desc     `--rule`과 그 뒤의 값을 규칙의 번호로 읽고, 나머지 인자와 함께 반환합니다.
// @example  (["--rule", "3.8,4.3", "src"]) → {numbers: ["3.8", "4.3"], rest: ["src"]}
// -----------------------------------------------------------------------------------------------------------------------------------------
const splitRuleArgs = (args: string[]): {numbers: string[]; rest: string[]} => {
	const values = new Set(args.flatMap((arg, index) => (arg === rule_option ? [index + 1] : [])));
	const numbers = [...values].flatMap((index) => (args[index] ?? "").split(","));

	return {numbers: [...new Set(numbers)], rest: args.filter((arg, index) => arg !== rule_option && !values.has(index))};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행할 규칙의 조회
//
// @desc        `--rule`의 번호마다 스킬의 `check/NN-MM.ts`를 불러와, 나머지 인자와 함께 반환합니다.
// @constraint  검사가 없는 번호가 있으면 오류를 출력하고 종료 코드를 1로 설정하며, undefined를 반환합니다.
// @caution     링크한 프로젝트에서도 그 프로젝트 안의 경로가 되도록, 규칙 파일의 경로는 실행한 경로에서 만듭니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const loadRules = async (
	args: string[],
	skillUrl: string,
	location: RuleLocation = {skillDir: dirname(process.argv[1] ?? "")},
): Promise<{rules: SelectedRule[]; rest: string[]} | undefined> => {
	const split = splitRuleArgs(args);
	const toCheckUrl = (number: string) => new URL(`./check/${toFileStem(number)}.ts`, skillUrl);
	const unknown = split.numbers.filter((number) => !(rule_number.test(number) && existsSync(toCheckUrl(number))));
	if (unknown.length > 0) {
		const folder = new URL("./check/", skillUrl);
		const known = (existsSync(folder) ? readdirSync(folder) : [])
			.filter((name) => check_file.test(name))
			.map((name) => name.replace(check_file, (_match, section, order) => `${Number(section)}.${Number(order)}`));

		console.error(`검사가 없는 규칙 번호입니다(${unknown.join(", ") || "번호 없음"}). 검사가 있는 번호: ${known.join(", ") || "없음"}`);
		process.exitCode = fail_code;

		return undefined;
	}

	const rules = await Promise.all(
		split.numbers.map(async (number) => {
			const rulesDir = join(location.skillDir, "rules");
			const stem = toFileStem(number);
			const check: {findFaults: RuleCheck} = await import(toCheckUrl(number).href);

			return {number, ruleFile: relative(process.cwd(), join(rulesDir, `${stem}.md`)), findFaults: check.findFaults};
		}),
	);

	return {rules, rest: split.rest};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사의 실행
//
// @desc        파일마다 규칙의 검사를 실행하여, 위반을 파일과 위치의 차례로 반환합니다.
// @constraint  검사에는 프로젝트 루트를 기준으로 한 경로를 전달하며, 위반에는 작업 폴더를 기준으로 한 경로를 적습니다.
// @constraint  구문 오류로 읽지 못한 파일은 위반이 없는 파일로 처리하지 않고, 그 사실을 위반으로 반환합니다.
// @caution     생성된 파일은 손으로 고치지 않으므로 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findRuleFaults = <Rule extends SelectedRule>(rules: Rule[], paths: string[], parseSync: ParseSync): RuleFault<Rule>[] => {
	if (rules.length === 0) return [];

	return paths.flatMap((path) => {
		const source = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
		if (isGenerated({path, source})) return [];

		const shownPath = relative(process.cwd(), path).split(sep).join("/");
		const root = findProjectRoot(path);
		const file = {...readCheckedFile(toPathFrom({folder: root, path}), source, parseSync), root};
		if (file.failure !== undefined) {
			return [{path: shownPath, line: 1, message: `구문 오류가 있어 규칙을 검사하지 못했습니다: ${file.failure}`}];
		}

		try {
			return rules
				.flatMap((rule) => rule.findFaults(file).map((fault) => ({rule, fault})))
				.toSorted((left, right) => left.fault.start - right.fault.start)
				.map((found) => ({
					path: shownPath,
					line: source.slice(0, found.fault.start).split("\n").length,
					message: found.fault.message.replace(/\s*\n\s*/g, " "),
					rule: found.rule,
				}));
		} catch (error) {
			if (!(error instanceof Error && error.name === "CssSyntaxError")) throw error;

			const line = "line" in error ? Number(error.line) : 1;

			return [{path: shownPath, line, message: `구문 오류가 있어 규칙을 검사하지 못했습니다: ${error.message}`}];
		}
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사의 출력 줄
//
// @desc  규칙 검사를 실행하여, 위반마다 출력할 한 줄을 파일과 위치의 차례로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runRules = (rules: SelectedRule[], paths: string[], parseSync: ParseSync): string[] =>
	findRuleFaults(rules, paths, parseSync).map((fault) => {
		const place = `${fault.path}:${fault.line}`;

		return fault.rule === undefined
			? `${place} ${fault.message}`
			: `${place} ${fault.rule.number} ${fault.message} (${fault.rule.ruleFile})`;
	});
