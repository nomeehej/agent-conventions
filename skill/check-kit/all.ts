import {existsSync, readdirSync, readFileSync} from "node:fs";
import {dirname, join, relative, resolve, sep} from "node:path";
import {pathToFileURL} from "node:url";

import {isEntry} from "./entry.ts";
import {listFiles} from "./files.ts";
import {checked_file, listOwners, skill_kinds} from "./owner.ts";
import type {SkillKind} from "./owner.ts";
import {findParser, missing_parser} from "./parser.ts";
import type {ParseSync} from "./parser.ts";
import {fail_code, printSummary} from "./report.ts";
import type {Violation} from "./report.ts";
import {findRuleFaults, loadRules} from "./rules.ts";
import type {RuleFault, SelectedRule} from "./rules.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 스킬 검사의 상수
//
// check_file    `check/` 폴더에서 규칙 하나의 검사인 파일입니다.
// skill_name    `SKILL.md`의 머리글에 적힌 스킬의 이름입니다.
// syntax_fault  comment 검사가 파일을 읽지 못한 경우의 문구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const all_option = "--all";
const usage = "쓰는 법: node check.ts --all <파일이나 폴더>";
const check_file = /^(\d{2})-(\d{2})\.ts$/;
const skill_name = /^name: convention-([a-z]+)$/m;
const syntax_fault = "구문 오류가 있어 검사하지 못했습니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙을 소유한 스킬이 붙은 검사
//
// skill  규칙을 소유한 스킬입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface OwnedRule extends SelectedRule {
	skill: SkillKind;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 파일 하나
//
// kinds  검사할 스킬입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Target {
	path: string;
	kinds: SkillKind[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 출력할 위반 하나
//
// rule      스킬의 이름과 규칙 번호입니다.
// message   고치는 방법입니다.
// ruleFile  규칙 파일의 경로이며, 번호가 없는 검사에서는 빈 문자열입니다.
// rank      스킬과 규칙 번호의 차례입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Finding {
	path: string;
	line: number;
	rule: string;
	message: string;
	ruleFile: string;
	rank: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 옆에 있는 스킬의 조회
//
// @desc        실행한 스킬과 같은 폴더에 있는 스킬을 이름과 경로의 목록으로 반환합니다.
// @constraint  프로젝트는 스킬을 하나씩 링크하므로, 링크를 따라간 폴더가 아니라 실행한 경로의 폴더에서 찾습니다.
// @constraint  폴더의 이름은 프로젝트마다 다르므로, 스킬은 `SKILL.md`의 이름으로 판정합니다.
// @caution     같은 스킬이 둘이면 실행한 스킬의 폴더를 씁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findSkills = (skillDir: string): Map<SkillKind, string> => {
	const invoked = resolve(skillDir);
	const parent = dirname(invoked);
	const dirs = [...readdirSync(parent).map((name) => join(parent, name)), invoked];
	const found = dirs.flatMap((dir) => {
		const guide = join(dir, "SKILL.md");
		if (!(existsSync(guide) && existsSync(join(dir, "check.ts")))) return [];

		const name = skill_name.exec(readFileSync(guide, "utf8"))?.[1];
		const kind = skill_kinds.find((candidate) => candidate === name);

		return kind === undefined ? [] : [[kind, dir] as const];
	});

	return new Map(found);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 모든 규칙 검사 조회
//
// @desc  스킬의 `check/` 폴더에 있는 모든 검사를 불러와 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const loadSkillRules = async (kind: SkillKind, dir: string): Promise<OwnedRule[]> => {
	const checkDir = join(dir, "check");
	const numbers = (existsSync(checkDir) ? readdirSync(checkDir) : []).flatMap((name) => {
		const found = check_file.exec(name);

		return found ? [`${Number(found[1])}.${Number(found[2])}`] : [];
	});
	if (numbers.length === 0) return [];

	const selected = await loadRules(["--rule", numbers.join(",")], pathToFileURL(join(dir, "check.ts")).href, {skillDir: dir});

	return (selected?.rules ?? []).map((rule) => ({...rule, skill: kind}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위반을 만드는 값
//
// kind  위반을 찾은 스킬입니다.
// rule  번호가 있는 검사의 규칙이며, 번호 없는 검사에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface FindingSource {
	path: string;
	line: number;
	kind: SkillKind;
	message: string;
	rule?: OwnedRule;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위반의 생성
//
// @desc  스킬과 규칙 번호를 붙여 출력할 위반을 만듭니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildFinding = (source: FindingSource): Finding => {
	const number = source.rule?.number ?? "";
	const [section = "0", order = "0"] = number.split(".");

	return {
		path: source.path,
		line: source.line,
		rule: [source.kind, number].filter(Boolean).join(" "),
		message: source.message,
		ruleFile: source.rule?.ruleFile ?? "",
		rank: [skill_kinds.indexOf(source.kind), section.padStart(2, "0"), order.padStart(2, "0")].join("."),
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// comment와 typescript의 자체 검사
//
// @desc  두 스킬의 `check.ts`가 번호 없이 확인하는 항목을 실행하여, 위반과 comment의 상자 예를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findOwnFindings = async (
	skills: Map<SkillKind, string>,
	targets: Target[],
	parseSync: ParseSync,
): Promise<{findings: Finding[]; failures: Map<string, string>; hints: string[]}> => {
	const listPaths = (kind: SkillKind) => targets.filter((target) => target.kinds.includes(kind)).map((target) => target.path);
	const toFinding = (kind: SkillKind, violation: Violation) =>
		buildFinding({path: toShownPath(violation.path), line: violation.line, kind, message: violation.message});

	const commentDir = skills.get("comment");
	const typescriptDir = skills.get("typescript");
	const comment: typeof import("../comment/check.ts") | undefined =
		commentDir === undefined ? undefined : await import(pathToFileURL(join(commentDir, "check.ts")).href);
	const typescript: typeof import("../typescript/check.ts") | undefined =
		typescriptDir === undefined ? undefined : await import(pathToFileURL(join(typescriptDir, "check.ts")).href);

	const fix = `node ${relative(process.cwd(), join(commentDir ?? "", "check.ts"))} --fix <파일>`;
	const commentPaths = listPaths("comment");
	const typedPaths = listPaths("typescript");
	const options = {parseSync, isFixed: false, toFixCommand: () => fix};
	const commented = commentPaths.length === 0 ? [] : (comment?.findOwnFaults(commentPaths, options) ?? []);
	const typed = typedPaths.length === 0 ? [] : (typescript?.findOwnFaults(typedPaths, parseSync, false).violations ?? []);
	const unread = commented.filter((violation) => violation.message === syntax_fault);

	return {
		findings: [
			...commented.filter((violation) => violation.message !== syntax_fault).map((violation) => toFinding("comment", violation)),
			...typed.map((violation) => toFinding("typescript", violation)),
		],
		failures: new Map(
			unread.map((violation) => [toShownPath(violation.path), `${toShownPath(violation.path)}:1 ${violation.message}: ${violation.text}`]),
		),
		hints: comment?.listHints(commented) ?? [],
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 출력하는 경로
//
// @desc  작업 폴더를 기준으로 `/`로 나눈 경로를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const toShownPath = (path: string): string => relative(process.cwd(), path).split(sep).join("/");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 값이 같은 위반의 묶음
//
// @desc     toKey의 값이 같은 위반끼리, 처음 나온 차례로 묶어 반환합니다.
// @caution  `Map.groupBy`는 이 저장소의 타입 검사 기준보다 새 기능이므로 쓰지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const groupFindings = (findings: Finding[], toKey: (finding: Finding) => string): [string, Finding[]][] => {
	const groups = new Map<string, Finding[]>();

	for (const finding of findings) {
		const group = groups.get(toKey(finding));

		if (group) group.push(finding);
		else groups.set(toKey(finding), [finding]);
	}

	return [...groups];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위반 목록의 출력 줄
//
// @desc        고치는 방법마다 한 줄을 적고, 그 아래에 파일마다 위반한 줄 번호를 한 줄로 적어 반환합니다.
// @constraint  문구의 이름이 다르면 고치는 방법도 다르므로, 문구가 같은 위반만 묶습니다.
// @constraint  규칙 파일의 경로는 규칙마다 처음 한 번만 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const formatFindings = (findings: Finding[]): string[] => {
	const sorted = findings.toSorted(
		(left, right) => left.rank.localeCompare(right.rank) || left.path.localeCompare(right.path) || left.line - right.line,
	);

	const shown = new Set<string>();

	return groupFindings(sorted, (finding) => `${finding.rule} ${finding.message}`).flatMap(([head, group]) => {
		const [first] = group;
		const ruleFile = first?.ruleFile && !shown.has(first.rule) ? ` (${first.ruleFile})` : "";
		shown.add(first?.rule ?? "");

		return [
			`${head}${ruleFile}`,
			...groupFindings(group, (finding) => finding.path).map(
				([path, found]) => `  ${path}:${found.map((finding) => finding.line).join(",")}`,
			),
		];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 스킬의 검사 실행
//
// @desc        파일마다 그 파일을 소유한 스킬의 검사를 번호 없이, 번호와 함께 실행하여 한 목록과 요약 한 줄을 출력합니다.
// @constraint  `--all` 밖의 옵션이나 파일이 없으면, 쓰는 법을 출력하고 종료 코드를 1로 설정합니다.
// @caution     바꾼 파일에는 지운 파일이 있으므로, 없는 경로는 알리고 종료 코드를 1로 설정한 채 나머지를 검사합니다.
// @caution     postcss가 없으면 스타일시트의 css 검사만 건너뛰고, 그 사실을 출력하여 종료 코드를 1로 설정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runAll = async (skillDir = dirname(process.argv[1] ?? "")): Promise<void> => {
	const paths = process.argv.slice(2).filter((arg) => arg !== all_option);
	const parser = await findParser();
	const isInvalid = paths.length === 0 || paths.some((path) => path.startsWith("--"));
	if (isInvalid || parser === undefined) {
		console.error(isInvalid ? usage : missing_parser);
		process.exitCode = fail_code;

		return;
	}

	const skills = findSkills(skillDir);
	if (skills.size === 0) {
		console.error("검사할 스킬을 찾지 못했습니다. 스킬 폴더의 SKILL.md를 확인합니다.");
		process.exitCode = fail_code;

		return;
	}

	const missing = paths.filter((path) => !existsSync(path));
	const files = new Set(
		paths
			.filter((path) => existsSync(path))
			.flatMap((path) => listFiles(path, checked_file))
			.filter((path) => checked_file.test(path))
			.map((path) => resolve(path)),
	);
	const targets = [...files].flatMap((path) => {
		const program = path.endsWith(".css") ? undefined : parser.parseSync(path, readFileSync(path, "utf8")).program;
		const kinds = listOwners(path, program).filter((kind) => skills.has(kind));

		return kinds.length > 0 ? [{path, kinds}] : [];
	});

	const loaded = await Promise.all([...skills].map(async ([kind, dir]) => [kind, await loadSkillRules(kind, dir)] as const));
	const rules = new Map(loaded);
	const skipped = new Set<string>();

	const ruled: RuleFault<OwnedRule>[] = targets.flatMap((target) => {
		const selected = target.kinds.flatMap((kind) => rules.get(kind) ?? []);

		try {
			return findRuleFaults(selected, [target.path], parser.parseSync);
		} catch (error) {
			if (!(error instanceof Error && error.message.startsWith("postcss"))) throw error;

			skipped.add(error.message);

			return findRuleFaults(
				selected.filter((rule) => rule.skill !== "css"),
				[target.path],
				parser.parseSync,
			);
		}
	});
	const own = await findOwnFindings(skills, targets, parser.parseSync);

	const failures = new Map([
		...own.failures,
		...ruled.flatMap((fault) => (fault.rule === undefined ? [[fault.path, `${fault.path}:${fault.line} ${fault.message}`] as const] : [])),
	]);
	const findings = [
		...own.findings,
		...ruled.flatMap((fault) =>
			fault.rule === undefined
				? []
				: [buildFinding({path: fault.path, line: fault.line, kind: fault.rule.skill, message: fault.message, rule: fault.rule})],
		),
	];

	for (const line of [...failures.values(), ...formatFindings(findings), ...own.hints]) console.log(line);
	for (const message of [...skipped, ...missing.map((path) => `없는 경로입니다: ${path}`)]) console.error(message);

	printSummary(targets.length, failures.size + findings.length);
	if (skipped.size > 0 || missing.length > 0) process.exitCode = fail_code;
};

if (isEntry(import.meta.url)) void runAll();
