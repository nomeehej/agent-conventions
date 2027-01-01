import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";
import {fileURLToPath, pathToFileURL} from "node:url";
import {parseSync} from "oxc-parser";

import {readCheckedFile} from "../skill/check-kit/parser.ts";
import type {RuleCheck} from "../skill/check-kit/rules.ts";
import {listRuleExampleFiles} from "../src/rule-examples.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사 테스트의 기준
//
// check_file   `check/` 폴더에서 규칙 하나의 검사인 파일입니다. 그 밖의 파일은 검사들이 함께 쓰는 코드입니다.
// file_line    예제에서 파일의 경로를 적은 줄입니다. 그 아래의 코드는 이 경로의 파일 하나로 검사합니다.
// hidden_line  문서에 표시하는 생략 표시입니다. 검사할 코드에서는 비웁니다.
// empty_dir    검사할 파일이 없는 폴더입니다. node가 검사를 불러올 수 있는지 확인할 때 전달합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(repoDir, "skill");
const checkTimeoutMs = 30_000;
const check_file = /^(\d{2}-\d{2})\.ts$/;
const file_line = /^(?:\/\/|\/\*) *([\w@()[\]$./-]+\.(?:tsx?|css))(?:,[^\n]*?)? *(?:\*\/)?$/m;
const hidden_line = /^\s*(?:\/\/|\/\*)\s*(?:…|\.\.\.)\s*(?:\*\/)?\s*$/gm;

const workDir = mkdtempSync(path.join(tmpdir(), "rule-check-"));
const empty_dir = path.join(workDir, "empty");

mkdirSync(empty_dir);
after(() => rmSync(workDir, {recursive: true, force: true}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 명령의 실행
//
// @desc     tsx를 거치지 않고 node로 실행하며, 종료 코드와 출력을 반환합니다.
// @caution  작업 폴더에서 oxc-parser를 찾으므로, 의존 패키지가 있는 폴더에서 실행합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const run = (script: string, args: string[], cwd: string): {status: number | null; output: string} => {
	const result = spawnSync(process.execPath, [script, ...args], {cwd, encoding: "utf8", timeout: checkTimeoutMs});

	return {status: result.status, output: `${result.stdout}${result.stderr}`};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 블록의 파일 분리
//
// @desc  경로를 적은 줄마다 블록을 나누며, 첫 경로 앞의 코드는 블록의 이름을 경로로 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const splitExampleFiles = (code: string, name: string): {path: string; code: string}[] => {
	const parts = [name, ...code.split(file_line)];

	return parts
		.flatMap((part, index) => (index % 2 === 0 ? [{path: part, code: (parts[index + 1] ?? "").replace(hidden_line, "")}] : []))
		.filter((file) => file.code.trim() !== "");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제와 맞지 않는 검사의 조회
//
// @desc  스킬의 `check/NN-MM.ts`마다 node로 불러오는지 확인하고 규칙 파일의 예제를 검사하여, 맞지 않는 내용을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listExampleFailures = async (skill: string): Promise<string[]> => {
	const checkDir = path.join(skill, "check");
	const stems = existsSync(checkDir) ? readdirSync(checkDir).flatMap((name) => check_file.exec(name)?.[1] ?? []) : [];
	if (stems.length === 0) return [];

	const numbers = stems.map((stem) => stem.split("-").map(Number).join(".")).join(",");
	const loaded = run(path.join(skill, "check.ts"), ["--rule", numbers, empty_dir], repoDir);
	if (loaded.status !== 0) return [`${checkDir}: node cannot run the checks\n${loaded.output}`];

	const failures = stems.map(async (stem) => {
		const check = path.join(checkDir, `${stem}.ts`);
		const ruleName = readdirSync(path.join(skill, "rules")).find((name) => name.startsWith(`${stem}-`));
		if (ruleName === undefined) return [`${check}: no rule file`];

		const checkModule: {findFaults: RuleCheck; unseenExamples?: string[]} = await import(pathToFileURL(check).href);
		const examples = listRuleExampleFiles(readFileSync(path.join(skill, "rules", ruleName), "utf8"), stem)
			.filter((example) => /\.(?:tsx?|css)$/.test(example.filePath))
			.flatMap((example) => {
				const name = path.basename(example.filePath);
				const group = /^\d+-[a-z]+/.exec(name)?.[0] ?? name;

				return splitExampleFiles(example.code, name).map((file) => {
					const faults = checkModule.findFaults(readCheckedFile(file.path, file.code, parseSync));
					const isBroken = faults.some((fault) => !(Number.isInteger(fault.start) && fault.start >= 0) || fault.message === "");

					return {group, isHit: faults.length > 0, isBroken};
				});
			})
			.filter((example) => !checkModule.unseenExamples?.includes(example.group));
		const incorrect = [...new Set(examples.map((example) => example.group).filter((group) => group.endsWith("-incorrect")))];
		const missed = incorrect.filter((group) => !examples.some((example) => example.group === group && example.isHit));
		const wrong = examples.filter((example) => example.group.endsWith("-correct") && example.isHit);

		return [
			...(incorrect.length === 0 ? [`${check}: the rule has no Incorrect example to check`] : []),
			...(examples.some((example) => example.isBroken) ? [`${check}: a fault has no position or no message`] : []),
			...missed.map((group) => `${check}: ${group} is not hit`),
			...wrong.map((example) => `${check}: ${example.group} is hit`),
		];
	});

	return (await Promise.all(failures)).flat();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 지어낸 규칙이 있는 프로젝트의 생성
//
// @desc     스킬의 사본에 지어낸 규칙을 더하고 그 스킬을 링크한 프로젝트를 만들어, 두 폴더를 반환합니다.
// @caution  server의 사본에는 예제와 맞지 않게 만든 검사를 두며, 프로젝트에는 링크하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildLinkedProject = (): {skills: string; project: string} => {
	const skills = path.join(workDir, "checkout", "skill");
	const project = path.join(workDir, "project");
	const buildCheck = (body: string, extra: string = "") =>
		[
			'import type {RuleCheck} from "../../check-kit/rules.ts";',
			'import {visitNodes} from "../../check-kit/tree.ts";',
			"",
			extra,
			"export const findFaults: RuleCheck = (file) => {",
			"\tconst faults: {start: number; message: string}[] = [];",
			body,
			"",
			"\treturn faults;",
			"};",
			"",
		].join("\n");
	const pattern = buildCheck(
		[
			"\tvisitNodes(file.program, (node) => {",
			'\t\tif (node.type === "ObjectPattern") faults.push({start: node.start, message: "객체를 풀지 않고 읽습니다. 예: order.id"});',
			"\t});",
		].join("\n"),
		'export const unseenExamples = ["02-incorrect"];\n',
	);
	const checks: Record<string, Record<string, string>> = {
		typescript: {"99-01": pattern},
		react: {"99-01": pattern},
		server: {
			"99-02": buildCheck('\tif (file.path.endsWith("order/order-id.ts")) faults.push({start: 0, message: "a"});'),
			"99-03": buildCheck('\tfaults.push({start: Number.NaN, message: ""});'),
		},
	};
	const rule = [
		"# 객체의 필드 읽기",
		"",
		"객체를 구조분해하지 않습니다.",
		"",
		"**Incorrect 1 (객체를 풉니다):**",
		"",
		"```ts",
		"// order/find-order.ts",
		"const {id} = order;",
		"",
		"// order/order-id.ts",
		'export const order_id = "a";',
		"```",
		"",
		"**Incorrect 2 (배열을 풉니다):**",
		"",
		"```ts",
		"const [first] = orders;",
		"```",
		"",
		"**Correct 1 (이어서 읽습니다):**",
		"",
		"```ts",
		"const id = order.id;",
		"```",
		"",
	].join("\n");
	const command = [
		'import {runRuleCommand} from "../check-kit/command.ts";',
		"",
		"await runRuleCommand({skillUrl: import.meta.url, checkedFile: /\\.(?:ts|css)$/});",
		"",
	].join("\n");

	cpSync(path.join(skillDir, "check-kit"), path.join(skills, "check-kit"), {recursive: true});
	cpSync(path.join(skillDir, "typescript", "check.ts"), path.join(skills, "typescript", "check.ts"));

	for (const [skill, sources] of Object.entries(checks)) {
		mkdirSync(path.join(skills, skill, "check"), {recursive: true});
		mkdirSync(path.join(skills, skill, "rules"), {recursive: true});
		if (skill !== "typescript") writeFileSync(path.join(skills, skill, "check.ts"), command);

		for (const [stem, source] of Object.entries(sources)) {
			writeFileSync(path.join(skills, skill, "check", `${stem}.ts`), source);
			writeFileSync(path.join(skills, skill, "rules", `${stem}-values-read-fields.md`), rule);
		}
	}

	writeFileSync(path.join(workDir, "checkout", "package.json"), '{"type": "module"}\n');
	mkdirSync(path.join(project, ".claude", "skills"), {recursive: true});

	for (const skill of ["typescript", "react"]) {
		symlinkSync(path.join(skills, skill), path.join(project, ".claude", "skills", `convention-${skill}`));
	}

	symlinkSync(path.join(repoDir, "node_modules"), path.join(project, "node_modules"));
	mkdirSync(path.join(project, "src"));
	mkdirSync(path.join(project, "broken"));
	writeFileSync(path.join(project, "src", "order.ts"), "export const a = 5;\nconst {id} = order;\n");
	writeFileSync(path.join(project, "src", "made.ts"), "// Generated by Kubb. Do not edit manually.\nconst {id} = order;\n");
	writeFileSync(path.join(project, "src", "order.css"), ".order__root {\n\tcolor: red;\n}\n");
	writeFileSync(path.join(project, "broken", "order.ts"), "const = ;\n");

	return {skills, project};
};

const linked = buildLinkedProject();

test("every check of a rule hits each Incorrect example of its rule file and no Correct one", async () => {
	const skills = readdirSync(skillDir, {withFileTypes: true}).filter((entry) => entry.isDirectory());
	const failures = await Promise.all(skills.map((entry) => listExampleFailures(path.join(skillDir, entry.name))));

	assert.deepEqual(failures.flat(), []);
	assert.deepEqual(await listExampleFailures(path.join(linked.skills, "typescript")), []);
});

test("the example test reports a check that does not fit the examples of its rule", async () => {
	const skill = path.join(linked.skills, "server");
	const checkDir = path.join(skill, "check");

	assert.deepEqual(await listExampleFailures(skill), [
		`${path.join(checkDir, "99-02.ts")}: 02-incorrect is not hit`,
		`${path.join(checkDir, "99-03.ts")}: a fault has no position or no message`,
		`${path.join(checkDir, "99-03.ts")}: 03-correct is hit`,
	]);
});

test("a rule number adds the check of that rule, also through a linked folder", () => {
	const check = ".claude/skills/convention-typescript/check.ts";
	const rule = ".claude/skills/convention-typescript/rules/99-01-values-read-fields.md";
	const fault = `src/order.ts:2 99.1 객체를 풀지 않고 읽습니다. 예: order.id (${rule})`;
	const plain = run(check, ["src"], linked.project);
	const ruled = run(check, ["--rule", "99.1", "src"], linked.project);
	const noticed = run(check, ["--notice", "src", "--rule", "99.1,99.1"], linked.project);

	assert.deepEqual(plain, {status: 0, output: "파일 2개, 위반 0개\n"});
	assert.deepEqual(ruled, {status: 1, output: `${fault}\n파일 2개, 위반 1개\n`});
	assert.deepEqual(noticed, {status: 1, output: `${fault}\n알림 0개\n파일 2개, 위반 1개\n`});
});

test("a skill with rule checks only runs them over the files that it names", () => {
	const check = ".claude/skills/convention-react/check.ts";
	const rule = ".claude/skills/convention-react/rules/99-01-values-read-fields.md";
	const fault = `src/order.ts:2 99.1 객체를 풀지 않고 읽습니다. 예: order.id (${rule})`;

	assert.deepEqual(run(check, ["src"], linked.project), {status: 1, output: "쓰는 법: node check.ts --rule 3.8,4.3 <파일이나 폴더>\n"});
	assert.deepEqual(run(check, ["--rule", "99.1", "src"], linked.project), {status: 1, output: `${fault}\n파일 3개, 위반 1개\n`});
	assert.equal(run(check, [], linked.project).status, 1);
});

test("a rule check skips a file in a folder of a code generator", () => {
	const source = "// @ts-nocheck\nconst {id} = order;\n";

	for (const folder of ["made/__generated__", "made/written"]) {
		mkdirSync(path.join(linked.project, folder), {recursive: true});
		writeFileSync(path.join(linked.project, folder, "order.ts"), source);
	}

	const {output} = run(".claude/skills/convention-react/check.ts", ["--rule", "99.1", "made"], linked.project);

	assert.deepEqual(
		[...output.matchAll(/^(\S+?):\d+ /gm)].map(([, file]) => file),
		["made/written/order.ts"],
	);
});

test("a file that does not parse is reported and not counted as clean", () => {
	const broken = run(".claude/skills/convention-react/check.ts", ["--rule", "99.1", "broken"], linked.project);

	assert.equal(broken.status, 1);
	assert.match(broken.output, /^broken\/order\.ts:1 구문 오류가 있어 규칙을 검사하지 못했습니다: .+\n파일 1개, 위반 1개\n$/);
});

test("a number without a check ends with an error before the files are read", () => {
	const check = ".claude/skills/convention-typescript/check.ts";
	const unknown = (number: string) => `검사가 없는 규칙 번호입니다(${number}). 검사가 있는 번호: 99.1\n`;

	assert.deepEqual(run(check, ["--rule", "99.1,9.9", "src"], linked.project), {status: 1, output: unknown("9.9")});
	assert.deepEqual(run(check, ["--rule", "src"], linked.project), {status: 1, output: unknown("src")});
	assert.deepEqual(run(check, ["src", "--rule"], linked.project), {status: 1, output: unknown("번호 없음")});
});

test("each check of this repository gives the same output through a linked folder", () => {
	const targets: Record<string, string[]> = {
		blueprint: [path.join(skillDir, "blueprint", "sample", "docs", "design")],
		comment: [path.join(repoDir, "src")],
		typescript: [path.join(repoDir, "src")],
	};

	for (const [skill, args] of Object.entries(targets)) {
		const link = path.join(workDir, `convention-${skill}`);
		symlinkSync(path.join(skillDir, skill), link);

		const direct = run(path.join(skillDir, skill, "check.ts"), args, repoDir);

		assert.equal(direct.status, 0, direct.output);
		assert.deepEqual(run(path.join(link, "check.ts"), args, repoDir), direct);
	}
});
