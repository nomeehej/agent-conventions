import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";
import {fileURLToPath} from "node:url";

import {findBoxViolations} from "../src/rule-discipline.js";
import {toFenceBody} from "../src/snippets.js";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(repoDir, "skill");
const checkScript = path.join(skillDir, "typescript", "check.mjs");
const checkTimeoutMs = 30_000;
const checkedCode = [
	"src",
	"script",
	"test",
	"for-humanity.config.ts",
	"skill/stylelint.config.mjs",
	"skill/typescript/check.mjs",
	"skill/blueprint/check.mjs",
];

const workDir = mkdtempSync(path.join(tmpdir(), "typescript-check-"));

after(() => rmSync(workDir, {recursive: true, force: true}));

const runCheck = (targets: string[]): {status: number | null; output: string} => {
	const result = spawnSync(process.execPath, [checkScript, ...targets], {cwd: repoDir, encoding: "utf8", timeout: checkTimeoutMs});

	return {status: result.status, output: `${result.stdout}${result.stderr}`};
};

const readViolations = (source: string[]): {line: number; message: string}[] => {
	const file = path.join(workDir, "body.ts");
	writeFileSync(file, [...source, ""].join("\n"));

	return [...runCheck([file]).output.matchAll(/^\S+?:(\d+) (.*?): /gm)].map(([, line, message = ""]) => ({line: Number(line), message}));
};

// 함수의 첫 줄이 1이므로 본문의 줄 번호는 2부터입니다.
const readLines = (...body: string[]): number[] =>
	readViolations(["export const run = async () => {", ...body.map((line) => (line === "" ? line : `\t${line}`)), "};"]).map(
		({line}) => line,
	);

const edge = `// ${"-".repeat(88)}`;
const box = (...rows: string[]): string[] => [edge, "// 재고 행", "//", ...rows.map((row) => `// ${row}`), edge];

test("every Correct example and the code of this repository pass the check", () => {
	const examplesDir = path.join(workDir, "examples");
	const files = readdirSync(skillDir, {recursive: true, withFileTypes: true})
		.filter((entry) => entry.isFile() && /-correct[^/]*\.(?:tsx?|m?js)$/.test(entry.name))
		.map((entry) => path.join(entry.parentPath, entry.name));

	// 폴더로 넘기면 `check.mjs`가 TypeScript 파일만 찾으므로 파일을 하나씩 넘깁니다.
	const copies = files.map((file) => {
		const copy = path.join(examplesDir, path.relative(skillDir, file));
		mkdirSync(path.dirname(copy), {recursive: true});
		writeFileSync(copy, toFenceBody(readFileSync(file, "utf8")));

		return copy;
	});

	const examples = runCheck(copies);
	const code = runCheck(checkedCode);

	assert.ok(files.length > 400, `Correct 예제가 ${files.length}개뿐이다. 검사가 대상을 못 찾고 있다`);
	assert.ok(examples.output.includes(`파일 ${files.length}개, 위반 0개`), examples.output);
	assert.equal(examples.status, 0);
	assert.equal(code.status, 0, code.output);
});

test("an if that leaves stays with the value it checks, and the next step stands apart", () => {
	const value = "const order = await lock(id);";
	const wideValue = ["const order = await lock({", "\tid,", "});"];
	const leave = "if (order === undefined) return undefined;";
	const leaveInBlock = ["if (order === undefined) {", "\tlog(id);", "\tthrow new Error(id);", "}"];
	const leaveAgain = "if (order.isClosed) throw new Error(id);";
	const step = "return save(order);";

	assert.deepEqual(readLines(value, leave, "", step), []);
	assert.deepEqual(readLines(value, "", leave, "", step), [4]);
	assert.deepEqual(readLines(...wideValue, leave, "", step), []);
	assert.deepEqual(readLines(...wideValue, "", leave, "", step), [6]);
	assert.deepEqual(readLines(value, ...leaveInBlock, leaveAgain, "", step), []);
	assert.deepEqual(readLines(value, leave, "", leaveAgain, "", step), [5]);
	assert.deepEqual(readLines(value, leave, step), [4]);
	assert.deepEqual(readLines(value, "if (id === undefined) return undefined;", "", step), [3]);
	assert.deepEqual(readLines(value, "if (order.isLate) notify(order);", "", step), [3]);
	assert.deepEqual(readLines(value, "", "// 이유입니다", leave, "", step), []);
});

test("an if takes braces only when its body does not fit on one line", () => {
	const longCall = `notify("${"가".repeat(70)}");`;

	assert.deepEqual(readLines("if (isLate) notify(order);"), []);
	assert.deepEqual(readLines("if (isLate) {", "\tnotify(order);", "}"), [2]);
	assert.deepEqual(readLines("if (isLate)", "\tnotify(order);"), [2]);
	assert.deepEqual(readLines("if (isLate)", `\t${longCall}`), [2]);
	assert.deepEqual(readLines("if (isLate) {", `\t${longCall}`, "}"), []);
	assert.deepEqual(readLines("if (isLate) {", "\tnotify(order);", "\tclose(order);", "}"), []);
	assert.deepEqual(readLines("if (isLate) {", "\t// 이유입니다", "\tnotify(order);", "}"), []);
	assert.deepEqual(readLines("if (isLate) {", "\tfor (const id of ids) notify(id);", "}"), []);
});

test("the branches of one if are all on one line or all in braces", () => {
	assert.deepEqual(readLines("if (isLate) notify(order);", "else close(order);"), []);
	assert.deepEqual(readLines("if (isLate) {", "\tnotify(order);", "} else {", "\tclose(order);", "}"), [2]);
	assert.deepEqual(readLines("if (isLate) notify(order);", "else {", "\tlog(order);", "\tclose(order);", "}"), [2]);
	assert.deepEqual(readLines("if (isLate) {", "\tnotify(order);", "} else if (isOpen) {", "\tlog(order);", "\tclose(order);", "}"), []);
});

test("a box stands only on a type or constants of the module", () => {
	const table = box("onHand  예약된 수를 포함합니다.");
	const message = "상자는 파일 맨 바깥의 타입이나 const 위에만 둡니다";
	const fault = [{line: 1, message}];

	assert.deepEqual(readViolations([...table, "export interface Row {", "\tonHand: number;", "}"]), []);
	assert.deepEqual(readViolations([...table, "type Row = {onHand: number};"]), []);
	assert.deepEqual(readViolations([...table, "const onHand = 5;"]), []);
	assert.deepEqual(readViolations([...table, "const row = readRow({onHand: 5}, (value) => value);"]), []);
	assert.deepEqual(readViolations([...table, "const readRow = (onHand: number) => onHand;"]), fault);
	assert.deepEqual(readViolations([...table, "const Row = memo(({onHand}: RowProps) => onHand);"]), fault);
	assert.deepEqual(readViolations([...table, "let onHand = 5;"]), fault);
	assert.deepEqual(readViolations([...table, "", "// 이유입니다.", "type Row = {onHand: number};"]), fault);
	assert.deepEqual(readViolations(["export const run = () => {", ...table.map((line) => `\t${line}`), "\tconst onHand = 5;", "};"]), [
		{line: 2, message},
	]);
});

test("the names of a box are in the code below it and keep its order", () => {
	const type = ["type Row = {", "\tonHand?: number;", "\tavailable?: number;", "};"];
	const missing = "상자의 이름이 아래 코드에 없습니다(reserved)";
	const moved = "상자의 이름이 코드와 다른 차례에 있습니다(onHand)";

	assert.deepEqual(readViolations([...box("onHand     가", "available  나", "undefined  다"), ...type]), []);
	assert.deepEqual(readViolations([...box("onHand, available  가", "                   나"), ...type]), []);
	assert.deepEqual(readViolations([...box("Variant=Fill  가", "예외          나"), ...type]), []);
	assert.deepEqual(readViolations([...box("onHand    가", "reserved  나"), ...type]), [{line: 1, message: missing}]);
	assert.deepEqual(readViolations([...box("available  가", "onHand     나"), ...type]), [{line: 1, message: moved}]);
	assert.deepEqual(readViolations([...box("onHand    가", "reserved  나"), "const onHand = 1;", "const reserved = 2;"]), []);
	assert.deepEqual(readViolations([...box("onHand    가", "reserved  나"), "const onHand = 1;", "", "const reserved = 2;"]), [
		{line: 1, message: missing},
	]);
});

test("line comments take two lines, and call examples take four", () => {
	const reason = "// 이유입니다.";
	const example = "// readRow(0) → 1";

	assert.deepEqual(readLines(reason, reason, "save();"), []);
	assert.deepEqual(readLines(reason, reason, reason, "save();"), [2]);
	assert.deepEqual(readLines(reason, reason, "", reason, reason, "save();"), []);
	assert.deepEqual(readLines("save(); // 이유입니다.", reason, reason, "save();"), []);
	assert.deepEqual(readLines(reason, reason, "// biome-ignore lint/a: 이유입니다.", "save();"), []);
	assert.deepEqual(readLines(example, example, example, example, "save();"), []);
	assert.deepEqual(readLines(example, example, example, example, example, "save();"), [2]);
	assert.deepEqual(readLines(reason, example, example, "save();"), [2]);
});

test("the boxes of this repository keep one shape", () => {
	const type = "type Row = {onHand: number};";
	const files = checkedCode.flatMap((target) => {
		const names = target.includes(".") ? [""] : readdirSync(path.join(repoDir, target), {recursive: true, encoding: "utf8"});

		return names.map((name) => path.join(repoDir, target, name)).filter((file) => /\.(?:ts|mjs)$/.test(file));
	});
	const faults = files.flatMap((file) => findBoxViolations(readFileSync(file, "utf8").split("\n")).map((fault) => `${file}: ${fault}`));

	assert.deepEqual(faults, []);
	assert.deepEqual(findBoxViolations([...box("onHand  가", "        나"), type]), []);
	assert.equal(findBoxViolations([...box("onHand    가"), type]).length, 1);
	assert.equal(findBoxViolations([...box("  onHand  가"), type]).length, 1);
	assert.equal(findBoxViolations([...box("onHand  가", "available  나"), type]).length, 1);
	assert.equal(findBoxViolations([...box("창고에 있는 수입니다."), type]).length, 1);
	assert.equal(findBoxViolations([edge, "// 재고 행", "// onHand  가", edge, type]).length, 1);
	assert.equal(findBoxViolations([...box("onHand  가"), "", type]).length, 1);
	assert.equal(findBoxViolations(["const a = 1;", ...box("onHand  가"), type]).length, 1);
	assert.equal(findBoxViolations([...box(`onHand  ${"가".repeat(41)}`), type]).length, 1);
});
