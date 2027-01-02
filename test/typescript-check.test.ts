// biome-ignore-all lint/suspicious/noTemplateCurlyInString: 검사할 코드의 템플릿을 문자열로 적습니다.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";
import {fileURLToPath} from "node:url";

import {writeRuleExamples} from "../src/rule-examples.js";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(repoDir, "skill");
const checkScript = path.join(skillDir, "typescript", "check.ts");
const checkTimeoutMs = 30_000;
const checkedCode = [
	"src",
	"script",
	"test",
	"skill/stylelint.config.ts",
	"skill/check-kit",
	...readdirSync(skillDir)
		.flatMap((skill) => [`skill/${skill}/check.ts`, `skill/${skill}/check`])
		.filter((name) => existsSync(path.join(repoDir, name))),
];

const workDir = mkdtempSync(path.join(tmpdir(), "typescript-check-"));

after(() => rmSync(workDir, {recursive: true, force: true}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 명령의 실행
//
// @desc     저장소의 루트나 전달된 폴더에서 대상을 검사하며, 종료 코드와 출력을 반환합니다.
// @caution  폴더를 전달하면 TypeScript 파일만 확인하므로, JavaScript 예제가 포함되도록 파일을 하나씩 전달합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const runCheck = (targets: string[], cwd = repoDir): {status: number | null; output: string} => {
	const result = spawnSync(process.execPath, [checkScript, ...targets], {cwd, encoding: "utf8", timeout: checkTimeoutMs});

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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 알림의 조회
//
// @desc  코드를 컴포넌트의 본문으로 감싸 알림을 요청하며, 알림마다 줄 번호, 종류, 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readNotices = (...body: string[]): string[] => {
	const file = path.join(workDir, "notice.tsx");
	writeFileSync(file, ["export const Talk = (props: TalkProps) => {", ...body.map((line) => `\t${line}`), "};", ""].join("\n"));

	return [...runCheck(["--notice", file]).output.matchAll(/:(\d+) 알림: (.*?입니다)\((.*?)\): /g)].map(
		([, line, kind, name]) => `${line} ${kind} ${name}`,
	);
};

test("every Correct example and the code of this repository pass the check", async () => {
	const examplesDir = path.join(workDir, "examples");
	const corpusDir = path.join(workDir, "corpus");
	cpSync(skillDir, corpusDir, {recursive: true});
	await writeRuleExamples(corpusDir);

	const files = readdirSync(corpusDir, {recursive: true, withFileTypes: true})
		.filter((entry) => entry.isFile() && /-correct[^/]*\.(?:tsx?|m?js)$/.test(entry.name))
		.map((entry) => path.join(entry.parentPath, entry.name));

	const copies = files.map((file) => {
		const copy = path.join(examplesDir, path.relative(corpusDir, file));
		mkdirSync(path.dirname(copy), {recursive: true});
		writeFileSync(copy, readFileSync(file, "utf8"));

		return copy;
	});

	cpSync(path.join(repoDir, "biome.json"), path.join(examplesDir, "biome.json"));

	const examples = runCheck(copies);
	const code = runCheck(checkedCode);

	assert.ok(files.length > 400, `Correct 예제가 ${files.length}개뿐이다. 검사가 대상을 못 찾고 있다`);
	assert.ok(examples.output.includes(`파일 ${files.length}개, 위반 0개`), examples.output);
	assert.equal(examples.status, 0);
	assert.equal(code.status, 0, code.output);
});

test("a file in a folder of a code generator is not checked, and the same file elsewhere is", () => {
	const source = "// @ts-nocheck\nexport const run = (id: string) => {\n\tif (id) {\n\t\treturn id;\n\t}\n};\n";
	const project = path.join(workDir, "made");

	for (const folder of ["__generated__", "__kubb", ".gen", "generated", "gen", "src"]) {
		mkdirSync(path.join(project, folder, "order"), {recursive: true});
		writeFileSync(path.join(project, folder, "order", "row.ts"), source);
	}

	const inside = ["__generated__", "__kubb", ".gen", "generated"].map((folder) => `${folder}/order/row.ts`);
	const {output} = runCheck([...inside, "gen/order/row.ts", "src/order/row.ts"], project);

	assert.deepEqual(
		[...output.matchAll(/^(\S+?):\d+ /gm)].map(([, file]) => file),
		["gen/order/row.ts", "src/order/row.ts"],
	);
	assert.equal(runCheck(["row.ts"], path.join(project, "generated", "order")).status, 1);
	assert.equal(runCheck([path.join(project, "generated", "order", "row.ts")], path.join(project, "src")).status, 1);

	writeFileSync(path.join(project, "src", "order", "row.ts"), `// Generated by Kubb. Do not edit manually.\n${source}`);
	assert.deepEqual(runCheck(["src"], project), {status: 0, output: "파일 1개, 위반 0개\n"});
});

test("a head that tells that the file is made leaves it out, and a sentence about a made thing does not", () => {
	const project = path.join(workDir, "head");
	const made = [
		"// Generated by Kubb.",
		"// Code generated by protoc-gen-go. DO NOT EDIT.",
		"// This file was automatically generated by TanStack Router.",
		"// This file is auto-generated by @hey-api/openapi-ts",
		"// This file has been generated from openapi.yaml.",
		"// This is an autogenerated file.",
		"/* This file was auto generated by the build. */",
	];
	const written = [
		"// This file parses the report generated by the billing job.",
		"// This file is manually-edited by diffing against an autogenerated file.",
		"// This is where the ids generated by the server are read.",
	];

	mkdirSync(project, {recursive: true});
	for (const [index, head] of [...made, ...written].entries()) {
		writeFileSync(
			path.join(project, `${index}.ts`),
			`${head}\nexport const run = (id: string) => {\n\tif (id) {\n\t\treturn id;\n\t}\n};\n`,
		);
	}

	const {output} = runCheck(["."], project);

	assert.deepEqual(
		[...output.matchAll(/^(\d+)\.ts:\d+ /gm)].map(([, index]) => Number(index)).toSorted((left, right) => left - right),
		written.map((_head, index) => made.length + index),
	);
});

test("a ternary inside another one counts through a template, and two side by side do not", () => {
	const file = path.join(workDir, "ternary.ts");
	const nested = [
		"const direct = `${a ? 1 : b ? 2 : 3}`;",
		'const branch = a ? `x${b ? 1 : 2}` : "";',
		'const both = `${a ? `x${b ? 1 : 2}` : ""}`;',
		'const joined = `${a ? "p" + (b ? 1 : 2) : ""}`;',
		'const called = `${a ? format(b ? 1 : 2) : ""}`;',
	];
	const apart = [
		"const side = `${a ? 1 : 2}-${b ? 3 : 4}`;",
		"const sum = `${(a ? 1 : 2) + (b ? 3 : 4)}`;",
		'const mapped = `${a ? list.map((item) => (item ? 1 : 2)) : ""}`;',
		'const mixed = a ? `${list.map((item) => (item ? 1 : 2))}` : "";',
	];

	writeFileSync(file, [...nested, ...apart, ""].join("\n"));

	assert.deepEqual(
		[...runCheck(["--rule", "3.7", file]).output.matchAll(/^\S+?:(\d+) /gm)].map(([, line]) => Number(line)),
		nested.map((_source, index) => index + 1),
	);
});

test("a function with a verb that is never used is named, and a name that a contract gives is not", () => {
	const file = path.join(workDir, "verb.ts");
	const named = [
		"const processRows = () => rows;",
		"function computeShare() {}",
		"class Rows { retrieveRow() {} }",
		"const makeRow = () => row;",
	];
	const kept = [
		"export const source = {computeShare: () => 1};",
		"class Store implements Contract { retrieveRow() {} }",
		"const transformRow: Transform = (row) => row;",
		"const convertRow = () => row;\ncreateClient({convertRow});",
		"const renderRow = () => row;",
		"const processed = 5;",
	];

	writeFileSync(file, [...named, ...kept, ""].join("\n"));

	assert.deepEqual(
		[...runCheck(["--rule", "3.9", file]).output.matchAll(/^\S+?:(\d+) 3\.9 /gm)].map(([, line]) => Number(line)),
		named.map((_source, index) => index + 1),
	);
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

test("a notice names a local function that calls another or is used once", () => {
	const chain = "다른 지역 함수를 부르는 지역 함수입니다";
	const once = "한 번만 쓰이는 지역 함수입니다";
	const toId = "const toId = (item: Item) => item.id;";
	const toName = "const toName = (item: Item) => names.get(toId(item));";
	const read = ["const show = () => {", "\tconst read = () => 5;", "\treturn read();", "};"];

	assert.deepEqual(readNotices(toId, "return toId(props.item);"), [`2 ${once} toId`]);
	assert.deepEqual(readNotices(toId, "return [toId(props.a), toId(props.b)];"), []);
	assert.deepEqual(readNotices(toId, toName, "return [toName(props.a), toName(props.b), toId(props.a)];"), [`3 ${chain} toName → toId`]);
	assert.deepEqual(readNotices(...read, "return [show(), show()];"), [`3 ${once} read`]);
});

test("a function that is passed on, handles an event or must stay a function has no notice", () => {
	const toId = "const toId = (item: Item) => item.id;";
	const toRank = "const toRank = (item: Item) => (item.a ? 1 : item.b ? 2 : 3)";
	const branches = ["const toRank = (item: Item) => {", "\tif (item.a) return 1;", "\tif (item.b) return 2;", "", "\treturn 3;", "};"];
	const count = "const count = (n: number): number => (n === 0 ? 0 : count(n - 1));";

	assert.deepEqual(readNotices(toId, "return props.items.map(toId);"), []);
	assert.deepEqual(readNotices(toId, "return <List toId={toId} />;"), []);
	assert.deepEqual(readNotices(toId, "return {toId};"), []);
	assert.deepEqual(readNotices(toId, "return toId;"), []);
	assert.deepEqual(readNotices(toId, "const id: ReturnType<typeof toId> = toId(props.a);"), []);
	assert.deepEqual(readNotices(toId, "const handleOpen = () => toId(props.a);", "handleOpen();", "return toId(props.b);"), []);
	assert.deepEqual(readNotices("const showTalk = useEffectEvent(() => open());", "return showTalk();"), []);

	assert.deepEqual(readNotices(`${toRank};`, "return toRank(props.item);"), []);
	assert.deepEqual(readNotices(`${toRank} as Rank;`, "return toRank(props.item);"), []);
	assert.deepEqual(readNotices(...branches, "return toRank(props.item);"), []);
	assert.deepEqual(readNotices("const isItem = (value: unknown): value is Item => check(value);", "return isItem(props.item);"), []);
	assert.deepEqual(readNotices(count, "return count(5);"), []);
	assert.deepEqual(readNotices("function* walk() {", "\tyield 5;", "}", "return walk();"), []);
	assert.deepEqual(readNotices("const load = async () => fetchTalk();", "void load();"), []);
});

test("a function used once has no notice when its code would be more than four levels deep at the call", () => {
	const notice = ["2 한 번만 쓰이는 지역 함수입니다 save"];
	const readCount = "const readCount = (item: Item) => item.count;";
	const readDeep = (code: string | string[], depth: number) => [
		...Array.from({length: depth}, (_, index) => `${"\t".repeat(index)}lists.forEach(() => {`),
		...[code].flat().map((line) => `${"\t".repeat(depth)}${line}`),
		...Array.from({length: depth}, (_, index) => `${"\t".repeat(depth - index - 1)}});`),
	];
	const flat = ["const save = (item: Item) => {", "\topen(item);", "\tclose(item);", "};"];
	const nested = ["const save = (item: Item) => {", "\tif (item.isOpen) {", "\t\topen(item);", "\t\tclose(item);", "\t}", "};"];
	const choice = ["const save = (item: Item) => {", "\tswitch (item.kind) {", "\t\tcase 1:", "\t\t\topen(item);", "\t}", "};"];
	const attempt = ["const save = (item: Item) => {", "\ttry {", "\t\topen(item);", "\t} catch {", "\t\tclose(item);", "\t}", "};"];
	const single = ["const save = (item: Item) => {", "\treturn item.name;", "};"];
	const narrow = ["const save = (item: Item) => {", "\titem.parts.forEach((part) => open(part));", "\tclose(item);", "};"];
	const inCase = ["switch (props.kind) {", "\tcase 1: {", "\t\tsave(item);", "\t}", "}"];
	const inElse = ["if (props.a) {", "\topen(item);", "} else if (props.b) {", "\tsave(item);", "}"];

	assert.deepEqual(readNotices(...flat, ...readDeep("save(item);", 4)), notice);
	assert.deepEqual(readNotices(...flat, ...readDeep("save(item);", 5)), []);
	assert.deepEqual(readNotices(...nested, ...readDeep("save(item);", 3)), notice);
	assert.deepEqual(readNotices(...nested, ...readDeep("save(item);", 4)), []);
	assert.deepEqual(readNotices(...choice, ...readDeep("save(item);", 3)), notice);
	assert.deepEqual(readNotices(...choice, ...readDeep("save(item);", 4)), []);
	assert.deepEqual(readNotices(...attempt, ...readDeep("save(item);", 3)), notice);
	assert.deepEqual(readNotices(...attempt, ...readDeep("save(item);", 4)), []);
	assert.deepEqual(readNotices(...narrow, ...readDeep("save(item);", 4)), notice);
	assert.deepEqual(readNotices(...flat, ...readDeep(inCase, 3)), notice);
	assert.deepEqual(readNotices(...flat, ...readDeep(inCase, 4)), []);
	assert.deepEqual(readNotices(...flat, ...readDeep(inElse, 3)), notice);
	assert.deepEqual(readNotices(...flat, ...readDeep(inElse, 4)), []);
	assert.deepEqual(readNotices(...single, ...readDeep("items.map((item) => save(item));", 4)), notice);
	assert.deepEqual(readNotices(...flat, ...readDeep("items.map((item) => save(item));", 4)), []);
	assert.deepEqual(readNotices(readCount, ...readDeep("items.map((item) => readCount(item));", 4)), [
		"2 한 번만 쓰이는 지역 함수입니다 readCount",
	]);
});

test("a name that is declared again inside is not a use of the outer function", () => {
	const run = "const run = () => 5;";
	const notice = ["2 한 번만 쓰이는 지역 함수입니다 run"];
	const again = ["const count = function run(n: number) {", "\treturn n === 0 ? 0 : run(n - 1);", "};"];
	const choice = ["switch (props.kind) {", "\tcase 1:", "\t\tconst run = 5;", "\tcase 2:", "\t\tlog(run);", "}"];

	assert.deepEqual(readNotices(run, "const read = (run: () => string) => run();", "return [read(a), read(b), run()];"), notice);
	assert.deepEqual(readNotices(run, "for (const run of props.items) run();", "return run();"), notice);
	assert.deepEqual(readNotices(run, "try {", "\topen();", "} catch (run) {", "\tlog(run);", "}", "return run();"), notice);
	assert.deepEqual(readNotices(run, ...choice, "return run();"), notice);
	assert.deepEqual(readNotices(run, ...again, "return [count(1), count(2), run()];"), notice);
});

test("an expression with thousands of terms is checked to its end, also for the notices", () => {
	const file = path.join(workDir, "wide.ts");
	const sum = Array.from({length: 20_000}, () => "item.name").join(" +\n");

	writeFileSync(
		file,
		`export const run = (item: Item) => {\n\tconst buildText = () => {\n\t\treturn ${sum};\n\t};\n\n\treturn buildText();\n};\n`,
	);

	assert.equal(runCheck([file]).output, "파일 1개, 위반 0개\n");
	assert.match(runCheck(["--notice", file]).output, /알림: 한 번만 쓰이는 지역 함수입니다\(buildText\).*\n알림 1개\n파일 1개, 위반 0개\n$/);
});

test("each file has the line width that Biome gives it, also by the overrides", () => {
	const project = path.join(workDir, "project");
	const query = "src/note/_query/find-note.ts";
	const queryTest = "src/note/_query/find-note.test.ts";
	const service = "src/note/_service/send-note.ts";
	const route = "src/note/[id].ts";
	const files = [query, queryTest, service, route];
	const condition = Array.from({length: 7}, (_, index) => `item.isReady${index}`).join(" && ");

	for (const file of files) {
		mkdirSync(path.dirname(path.join(project, file)), {recursive: true});
		writeFileSync(path.join(project, file), `export const run = (item: Item) => {\n\tif (${condition}) return item;\n};\n`);
	}

	const listNarrowFiles = (config: object, prefix = ""): string[] => {
		writeFileSync(path.join(project, "biome.json"), `${prefix}${JSON.stringify(config)}`);
		const {output} = runCheck(files, project);
		assert.match(output, /파일 4개, 위반 \d개\n$/);

		return files.filter((file) => output.includes(`${file}:2 `));
	};

	const buildOverride = (lineWidth: number, ...includes: string[]) => ({includes, formatter: {lineWidth}});
	const base = {formatter: {lineWidth: 200}};
	const narrowScript = {javascript: {formatter: {lineWidth: 100}}};

	assert.deepEqual(listNarrowFiles(base), []);
	assert.deepEqual(listNarrowFiles(base, "\uFEFF"), []);
	assert.deepEqual(listNarrowFiles({}), files);
	assert.deepEqual(listNarrowFiles({formatter: {lineWidth: 100}}), files);
	assert.deepEqual(listNarrowFiles({json: {formatter: {lineWidth: 100}}, ...base}), []);
	assert.deepEqual(listNarrowFiles({...base, ...narrowScript}), files);

	const cases: {overrides: object[]; expected: string[]}[] = [
		{overrides: [buildOverride(100, "src/*/_query/**", "!**/*.test.ts")], expected: [query]},
		{overrides: [buildOverride(100, "**", "!!src/note/_query/**")], expected: [service, route]},
		{overrides: [buildOverride(100, "./src/**/*.test.ts")], expected: [queryTest]},
		{overrides: [buildOverride(100, "**/{_service,_type}/**")], expected: [service]},
		{overrides: [buildOverride(100, "src/note/\\[id\\].ts")], expected: [route]},
		{overrides: [buildOverride(100, "src/note/{\\[id\\],\\{id\\}}.ts")], expected: [route]},
		{overrides: [buildOverride(100, "src/**"), buildOverride(200, "**/_query/**")], expected: [service, route]},
		{overrides: [buildOverride(100, "src/**"), {includes: ["src/**"], linter: {enabled: true}}], expected: files},
		{overrides: [{includes: ["**/_service/**"], ...narrowScript}], expected: [service]},
		{overrides: [buildOverride(100, "!src/**"), buildOverride(100, "src/*.ts"), buildOverride(100, "src")], expected: []},
		{overrides: [buildOverride(100, "src/note/_service/send.note.ts")], expected: []},
	];

	for (const {overrides, expected} of cases) {
		assert.deepEqual(listNarrowFiles({...base, overrides}), expected, JSON.stringify(overrides));
	}

	writeFileSync(path.join(project, "biome.json"), "// 줄 너비\n{}");
	const broken = runCheck(files, project);

	assert.equal(broken.status, 1);
	assert.match(broken.output, /biome\.json을 읽을 수 없습니다/);
});

test("the notices appear only with their option, and they keep the exit code and the last line", () => {
	const file = path.join(workDir, "option.ts");
	const body = ["export const run = (item: Item) => {", "\tconst toId = () => item.id;", "", "\treturn toId();", "};", ""];
	const lateIf = "\tif (item.isOpen) open();";

	writeFileSync(file, body.join("\n"));

	const noticed = runCheck(["--notice", file]);

	assert.equal(runCheck([file]).output, "파일 1개, 위반 0개\n");
	assert.equal(noticed.status, 0);
	assert.match(noticed.output, /알림: 한 번만 쓰이는 지역 함수입니다\(toId\): const toId.*\n알림 1개\n파일 1개, 위반 0개\n$/);

	writeFileSync(file, [...body.slice(0, 2), lateIf, ...body.slice(2)].join("\n"));

	const violated = runCheck(["--notice", file]);

	assert.equal(violated.status, 1);
	assert.match(violated.output, /\n알림 1개\n파일 1개, 위반 1개\n$/);
});
