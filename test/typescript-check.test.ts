import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";
import {fileURLToPath} from "node:url";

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
	"skill/comment/check.mjs",
	"skill/blueprint/check.mjs",
];

const workDir = mkdtempSync(path.join(tmpdir(), "typescript-check-"));

after(() => rmSync(workDir, {recursive: true, force: true}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 명령의 실행
//
// @desc     저장소의 루트에서 대상을 검사하며, 종료 코드와 출력을 반환합니다.
// @caution  폴더를 전달하면 TypeScript 파일만 확인하므로, JavaScript 예제가 포함되도록 파일을 하나씩 전달합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const runCheck = (targets: string[]): {status: number | null; output: string} => {
	const result = spawnSync(process.execPath, [checkScript, ...targets], {cwd: repoDir, encoding: "utf8", timeout: checkTimeoutMs});

	return {status: result.status, output: `${result.stdout}${result.stderr}`};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드의 위반 조회
//
// @desc  코드를 임시 파일로 저장하여 검사하며, 위반마다 줄 번호와 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readViolations = (source: string[]): {line: number; message: string}[] => {
	const file = path.join(workDir, "body.ts");
	writeFileSync(file, [...source, ""].join("\n"));

	return [...runCheck([file]).output.matchAll(/^\S+?:(\d+) (.*?): /gm)].map(([, line, message = ""]) => ({line: Number(line), message}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위반이 있는 줄의 조회
//
// @desc     코드를 함수의 본문으로 감싸 검사하며, 위반이 있는 줄의 번호를 반환합니다.
// @caution  함수의 첫 줄이 1이므로, 본문의 줄 번호는 2부터 시작합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readLines = (...body: string[]): number[] =>
	readViolations(["export const run = async () => {", ...body.map((line) => (line === "" ? line : `\t${line}`)), "};"]).map(
		({line}) => line,
	);

test("every Correct example and the code of this repository pass the check", () => {
	const examplesDir = path.join(workDir, "examples");
	const files = readdirSync(skillDir, {recursive: true, withFileTypes: true})
		.filter((entry) => entry.isFile() && /-correct[^/]*\.(?:tsx?|m?js)$/.test(entry.name))
		.map((entry) => path.join(entry.parentPath, entry.name));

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
