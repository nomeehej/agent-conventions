import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";
import {fileURLToPath} from "node:url";

import {writeRuleExamples} from "../src/rule-examples.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주석 검사 테스트의 기준
//
// pathComment  문서에 표시하는 파일의 경로와 생략 표시입니다. 검사할 사본에서는 비웁니다.
// missingBox   다른 스킬의 예제는 그 규칙과 관계없는 상자를 생략하므로, 이 위반은 제외합니다.
// checkedCode  주석의 상자를 확인하는 저장소의 코드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = path.join(repoDir, "skill");
const checkScript = path.join(skillDir, "comment", "check.ts");
const checkTimeoutMs = 60_000;
const boxWidth = 140;
const pathComment = /^\s*(?:\/\/|\/\*)\s*(?:[\w@()./-]+\.(?:tsx?|css|m?js)|…|\.\.\.)\s*(?:\*\/)?\s*$/;
const missingBox = "내보낸 선언 위에 상자를 둡니다";
const checkedCode = [
	"src",
	"script",
	"test",
	"skill/examples.d.ts",
	"skill/stylelint.config.ts",
	"skill/incorrect.stylelint.config.ts",
	"skill/check-kit",
	...readdirSync(skillDir)
		.flatMap((skill) => [`skill/${skill}/check.ts`, `skill/${skill}/check`])
		.filter((name) => existsSync(path.join(repoDir, name))),
];

const workDir = mkdtempSync(path.join(tmpdir(), "comment-check-"));

after(() => rmSync(workDir, {recursive: true, force: true}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 명령의 실행
//
// @desc  저장소의 루트에서 대상을 검사하며, 종료 코드와 출력을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const runCheck = (targets: string[], cwd = repoDir): {status: number | null; output: string} => {
	const result = spawnSync(process.execPath, [checkScript, ...targets], {
		cwd,
		encoding: "utf8",
		timeout: checkTimeoutMs,
		maxBuffer: 64 * 1024 * 1024,
	});

	return {status: result.status, output: `${result.stdout}${result.stderr}`};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드의 위반 조회
//
// @desc  코드를 임시 파일로 저장하여 검사하며, 위반의 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFaults = (source: string[], name = "body.tsx"): string[] => {
	const file = path.join(workDir, name);
	writeFileSync(file, [...source, ""].join("\n"));

	return [...runCheck([file]).output.matchAll(/^\S+?:\d+ (.*?): /gm)].map(([, message = ""]) => message);
};

const edge = (indent = 0): string => `// ${"-".repeat(boxWidth - 3 - indent * 2)}`;
const box = (...rows: string[]): string[] => [edge(), "// 재고 행", "//", ...rows.map((row) => `// ${row}`.trimEnd()), edge()];
const innerBox = (...rows: string[]): string[] =>
	[edge(1), "// 재고 상태", "//", ...rows.map((row) => `// ${row}`), edge(1)].map((line) => `\t${line}`);
const type = ["type Row = {", "\tonHand?: number;", "\tavailable?: number;", "};"];
const desc = "@desc  재고를 반환합니다.";

test("the comments of every Correct example and of the code of this repository pass the check", async () => {
	const examplesDir = path.join(workDir, "examples");
	const corpusDir = path.join(workDir, "corpus");
	cpSync(skillDir, corpusDir, {recursive: true});
	await writeRuleExamples(corpusDir);

	const files = readdirSync(corpusDir, {recursive: true, withFileTypes: true})
		.filter((entry) => entry.isFile() && /-correct[^/]*\.(?:tsx?|m?js|css)$/.test(entry.name))
		.map((entry) => path.join(entry.parentPath, entry.name));

	const copies = files.map((file) => {
		const copy = path.join(examplesDir, path.relative(corpusDir, file));
		const lines = readFileSync(file, "utf8").split("\n");
		mkdirSync(path.dirname(copy), {recursive: true});
		writeFileSync(copy, lines.map((line) => (pathComment.test(line) ? "" : line)).join("\n"));

		return copy;
	});

	const faults = runCheck(copies)
		.output.split("\n")
		.filter((line) => /:\d+ /.test(line) && (line.includes("/comment/") || !line.includes(missingBox)));
	const code = runCheck(checkedCode);

	assert.ok(files.length > 450, `Correct 예제가 ${files.length}개뿐이다. 검사가 대상을 못 찾고 있다`);
	assert.deepEqual(faults, []);
	assert.equal(code.status, 0, code.output);
});

test("a comment stands only in a box over a declaration", () => {
	const outside = "주석은 상자에만 씁니다. 위 상자의 `@caution  사실 한 문장` 같은 태그 줄로 옮깁니다";
	const place = "상자는 선언의 바로 위, 컴포넌트와 훅의 본문, 트랜잭션이 있고 본문이 30줄 이상인 service의 본문에만 둡니다";
	const overTest = "테스트와 describe의 위에는 상자를 두지 않습니다";

	assert.deepEqual(readFaults([...box("onHand  예약된 수를 포함합니다."), ...type]), []);
	assert.deepEqual(readFaults(["// 이유입니다.", ...type]), [outside]);
	assert.deepEqual(readFaults(["type Row = {", "\t// 예약된 수를 포함합니다.", "\tonHand: number;", "};"]), [outside]);
	assert.deepEqual(readFaults(["const Row = () => <p>{/* 재고 */}</p>;"]), [outside]);
	assert.deepEqual(readFaults(["/** 재고 행 */", ...type]), [outside]);
	assert.deepEqual(readFaults(["/** @jsxImportSource react */", ...type]), []);
	assert.deepEqual(readFaults(["// [!code ++]", ...type]), [outside]);
	assert.deepEqual(readFaults([...box("@caution  순서대로 실행합니다."), 'test.describe("재고", () => {});']), [overTest]);
	assert.deepEqual(readFaults([...box("@caution  순서대로 실행합니다."), 'test("재고", () => {});']), [overTest]);
	assert.deepEqual(readFaults([...box("@caution  순서대로 실행합니다."), 'test.use({locale: "ko-KR"});']), []);
	assert.deepEqual(readFaults(['describe("재고", () => {', ...innerBox("onHand  재고입니다."), "\tconst onHand = 5;", "});"]), [place]);
	assert.deepEqual(readFaults(["// biome-ignore lint/a: 이유입니다.", ...type]), []);
	assert.deepEqual(readFaults([...box("onHand  예약된 수를 포함합니다."), "", ...type]), [place]);
	assert.deepEqual(readFaults(["const read = () => {", ...innerBox("onHand  재고입니다."), "\tconst onHand = 5;", "};"]), [place]);
});

test("an exported function or type has a box, and a function box has a description", () => {
	const missing = (name: string) => [`내보낸 선언 위에 상자를 둡니다(${name})`];
	const read = "export const readRow = () => 5;";

	assert.deepEqual(readFaults([read]), missing("readRow"));
	assert.deepEqual(readFaults(["export const Row = memo(() => null);"]), missing("Row"));
	assert.deepEqual(readFaults(["export const Row = React.memo(BaseRow);"]), missing("Row"));
	assert.deepEqual(readFaults(["export const useTotal = create(set);"]), missing("useTotal"));
	assert.deepEqual(readFaults(["export const row_total = create(set);"]), []);
	assert.deepEqual(readFaults(["export default memo(Row);"]), missing("Row"));
	assert.deepEqual(readFaults(["const Row = () => null;", "export default memo(Row);"]), missing("Row"));
	assert.deepEqual(readFaults([...box(desc), "const Row = () => null;", "export default memo(Row);"]), []);
	assert.deepEqual(readFaults([...box(desc), "export default memo(Row);"]), []);
	assert.deepEqual(readFaults([...box(desc), "const Row = () => null;", "export default memo(forwardRef(Row));"]), []);
	assert.deepEqual(readFaults(["export const Row = memo(BaseRow) as typeof BaseRow;"]), missing("Row"));
	assert.deepEqual(readFaults(["const Row = () => null;", "export default memo(Row) as typeof Row;"]), missing("Row"));
	assert.deepEqual(readFaults(["export interface Row {", "\tonHand: number;", "}"]), missing("Row"));
	assert.deepEqual(readFaults([read.replace("export ", ""), "export const row_limit = 5;"]), []);
	assert.deepEqual(readFaults([...box(desc), read]), []);
	assert.deepEqual(readFaults(["export const rowSchema = z.object({id: z.string()});"]), missing("rowSchema"));
	assert.deepEqual(readFaults(["export const rowListSchema = rowSchema.array().openapi(description);"]), missing("rowListSchema"));
	assert.deepEqual(readFaults(["const rowSchema = z.object({id: z.string()});", "export const row_schema = readSchema();"]), []);
	assert.deepEqual(readFaults([...box("id  행의 ID입니다."), "export const rowSchema = z.object({id: z.string()});"]), []);
	const pair = ["export const nameSchema = z.string();", "export const noteSchema = z.string();"];
	assert.deepEqual(readFaults([...box("noteSchema  여러 줄로 적을 수 있습니다."), ...pair]), []);
	assert.deepEqual(readFaults([...box("@caution  순서대로 실행합니다."), ...pair]), missing("noteSchema"));
	assert.deepEqual(readFaults([...box("@ref  ACQ-1"), read]), ["함수의 상자에는 @desc를 적습니다(readRow)"]);
	assert.deepEqual(readFaults([read.replace("export ", ""), "type Row = string;", "export {readRow};", "export type {Row};"]), [
		...missing("readRow"),
		...missing("Row"),
	]);
	assert.deepEqual(readFaults([read.replace("export ", ""), "export default readRow;"]), missing("readRow"));
});

test("an overload has one box over its first signature, and a global type may have a box", () => {
	const overload = [
		"export function read(id: string): string;",
		"export function read(id: number): number;",
		"export function read(id: unknown) {",
		"\treturn id;",
		"}",
	];
	const inner = box("onHand  재고입니다.").map((line) => (line.startsWith("// ---") ? edge(1) : line));

	assert.deepEqual(readFaults([...box(desc), ...overload]), []);
	assert.deepEqual(readFaults(overload), ["내보낸 선언 위에 상자를 둡니다(read)"]);
	assert.deepEqual(
		readFaults([
			"declare global {",
			...[...inner, "interface Row {", "\tonHand: number;", "}"].map((line) => `\t${line}`),
			"}",
			"export {};",
		]),
		[],
	);
});

test("tool comments, license notices and generated files stay as they are, and a box may name a tool", () => {
	const outside = "주석은 상자에만 씁니다. 위 상자의 `@caution  사실 한 문장` 같은 태그 줄로 옮깁니다";
	const read = "const readRow = () => 5;";

	assert.deepEqual(readFaults(["// Copyright 2026 Shop", "// Licensed under MIT", "", ...box(desc), read]), []);
	assert.deepEqual(readFaults(['/// <reference types="node" />', "", read]), []);
	assert.deepEqual(readFaults([read, "// webpack 때문에 나눕니다."]), [outside]);
	assert.deepEqual(readFaults([read, "/// 이유입니다."]), [outside]);
	assert.deepEqual(readFaults([...box("webpackChunk  가"), "const webpackChunk = 5;"]), []);
	assert.deepEqual(readFaults(["// Generated by Kubb. Do not edit manually.", "export type Row = string;"]), []);
	assert.deepEqual(
		readFaults([...box("@desc     재고를 반환합니다.", "@caution  Do not edit the order of the keys."), read, "// 이유입니다."]),
		[outside],
	);
});

test("the comments of a file in a folder of a code generator stay as they are", () => {
	const source = ["// @ts-nocheck", "const readRow = () => 5;", "// 이유입니다."];

	for (const folder of ["generated", "written"]) {
		mkdirSync(path.join(workDir, folder), {recursive: true});
		writeFileSync(path.join(workDir, folder, "body.ts"), [...source, ""].join("\n"));
	}

	assert.equal(runCheck(["generated/body.ts"], workDir).status, 0);
	assert.equal(runCheck(["written/body.ts"], workDir).status, 1);
});

test("a component holds five boxes at most, and each names only what its section declares", () => {
	const fill = (count: number) => [
		"const Row = () => {",
		...Array.from({length: count}, (_, index) => ["", ...innerBox(`value${index}  재고입니다.`), `\tconst value${index} = 5;`]).flat(),
		"\treturn null;",
		"};",
	];

	const elsewhere = (name: string) => [`상자의 이름이 이 구획의 선언이 아닙니다(${name})`];
	const sections = (first: string, second: string) => [
		"const Row = () => {",
		...innerBox(`${first}  재고입니다.`),
		"\tconst [onHand, setOnHand] = useState(5);",
		"\tconst {data: available = 0, ...rest} = useStock(onHand);",
		"",
		...innerBox(`${second}  재고입니다.`),
		"\tconst handleClick = () => setOnHand(available);",
		"\tuseEffect(function showStock() {",
		"\t\thandleClick();",
		"\t}, []);",
		"\treturn <Stock rest={rest} />;",
		"};",
	];

	const screen = (...names: string[]) => [
		"const Row = () => {",
		...innerBox("form  재고입니다."),
		"\tconst {Field, ...form} = useForm();",
		"",
		...innerBox(...names.map((name) => `${name.padEnd(Math.max(...names.map((other) => other.length)))}  재고입니다.`)),
		"\tconst renderCell = () => <Cell />;",
		"\tconst isEmpty = form.count === 0;",
		"\treturn <Field isEmpty={isEmpty} renderCell={renderCell} />;",
		"};",
	];

	assert.deepEqual(readFaults(fill(5)), []);
	assert.deepEqual(readFaults(fill(6)), ["컴포넌트와 훅 안의 상자는 5개까지입니다"]);
	assert.deepEqual(readFaults(sections("available", "handleClick")), []);
	assert.deepEqual(readFaults(sections("rest", "showStock")), []);
	assert.deepEqual(readFaults(sections("onHand", "Stock")), []);
	assert.deepEqual(readFaults(sections("handleClick", "handleClick")), elsewhere("handleClick"));
	assert.deepEqual(readFaults(sections("onHand", "setOnHand")), elsewhere("setOnHand"));
	assert.deepEqual(readFaults(screen("renderCell", "isEmpty", "Cell", "Field")), []);
	assert.deepEqual(readFaults(screen("Field", "isEmpty")), ["화면의 상자에는 값과 함수를 구역보다 먼저 적습니다(isEmpty)"]);
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// service 표본의 조건
//
// opens  본문을 감싸는 호출의 이름입니다.
// lines  본문의 줄 수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ServiceSample {
	titles?: string[];
	rows?: string[];
	opens?: string;
	lines?: number;
	head?: string;
}

test("a long service with a transaction holds one box for each of its four sections", () => {
	const place = "상자는 선언의 바로 위, 컴포넌트와 훅의 본문, 트랜잭션이 있고 본문이 30줄 이상인 service의 본문에만 둡니다";
	const order = "service의 상자는 조회, 저장, 후속, 결과의 차례로 하나씩 둡니다";
	const name = "service의 구획은 조회, 저장, 후속, 결과입니다. 제목을 `의 조회`처럼 끝냅니다";
	const service = (params: ServiceSample) => {
		const {
			titles = ["재고의 조회", "재고의 저장", "재고의 결과"],
			rows = ["row", "saved", "count"],
			opens = "database.transaction",
			lines = 30,
		} = params;
		const code = [
			["\tconst row = await findRow(database);"],
			[
				`\tconst saved = await ${opens}(async (transaction) => {`,
				"\t\tconst row = await lockRow(transaction);",
				"\t\treturn row;",
				"\t});",
			],
			["\tconst count = await countRows(database);"],
		];
		const body = code.flatMap((statements, index) => [
			"",
			...innerBox(`${rows[index]}  재고입니다.`).map((line) => line.replace("재고 상태", titles[index] ?? "")),
			...statements,
		]);
		const filler = Array.from({length: lines - 9}, () => "\tawait wait();");

		return [
			...(params.head === undefined ? box("@desc  재고를 저장합니다.") : []),
			params.head ?? "export const saveRow = async (database: Database) => {",
			...body.slice(1),
			...filler,
			"\treturn {saved, count};",
			"};",
		];
	};

	const signature = "export async function saveRow(database: Database)";
	const overloaded = [
		...box("@desc  재고를 저장합니다."),
		`${signature}: Promise<void>;`,
		...service({head: `${signature} {`}).slice(0, -1),
		"}",
	];

	const stray = (row: string) => [`상자의 이름이 이 구획의 선언이 아닙니다(${row})`];

	assert.deepEqual(readFaults(service({})), []);
	assert.deepEqual(readFaults(service({opens: "prisma.$transaction"})), []);
	assert.deepEqual(readFaults(service({rows: ["row", "row", "count"]})), []);
	assert.deepEqual(readFaults(service({titles: ["Stock: read", "Stock: save", "Stock: result"]})), []);
	assert.deepEqual(readFaults(service({}).map((line) => line.replace("const row = await findRow(database);", "function row() {}"))), []);
	assert.deepEqual(readFaults(overloaded), []);
	assert.deepEqual(readFaults(service({lines: 29})), [place, place, place]);
	assert.deepEqual(readFaults(service({opens: "database.batch"})), [place, place, place]);
	assert.deepEqual(readFaults(service({head: "const saveRow = async (database: Database) => {"})), [place, place, place]);
	assert.deepEqual(readFaults(service({titles: ["재고의 저장", "재고의 조회", "재고의 결과"]})), [order]);
	assert.deepEqual(readFaults(service({titles: ["재고의 조회", "재고의 저장", "재고의 저장"]})), [order]);
	assert.deepEqual(readFaults(service({titles: ["재고의 준비", "재고의 저장", "재고의 결과"]})), [name]);
	assert.deepEqual(readFaults(service({rows: ["saved", "saved", "count"]})), stray("saved"));
	assert.deepEqual(readFaults(service({rows: ["row", "saved", "findRow"]})), stray("findRow"));
});

test("an expression with thousands of terms is checked to its end", () => {
	const file = path.join(workDir, "wide.ts");
	const sum = Array.from({length: 20_000}, () => "item.name").join(" +\n");

	writeFileSync(
		file,
		[...box("@desc  재고의 이름을 반환합니다."), "export const run = (item: Item) => {", `\treturn ${sum};`, "};", ""].join("\n"),
	);

	assert.equal(runCheck([file]).output, "파일 1개, 위반 0개\n");
});

test("a fault that needs the shape of a box shows one right box before the last line", () => {
	const file = path.join(workDir, "shape.ts");
	writeFileSync(file, "// 이유입니다.\n// 다른 이유입니다.\n\n// 또 다른 이유입니다.\n");

	const lines = runCheck([file]).output.trimEnd().split("\n");

	assert.equal(lines.filter((line) => line.startsWith("올바른 상자의 예입니다.")).length, 1);
	assert.equal(lines.at(-1), "파일 1개, 위반 2개");
	assert.equal(lines.at(-2), edge());
});

test("a row holds one name of the code in its order", () => {
	const split = "한 행에는 이름 하나와 설명 한 줄을 적습니다. 이름마다 `min  최소 가격입니다.`처럼 쓰고 다음 줄로 잇지 않습니다";

	assert.deepEqual(readFaults([...box("onHand     가", "available  나"), ...type]), []);
	assert.deepEqual(readFaults([...box("Variant=Fill  가"), ...type]), []);
	assert.deepEqual(readFaults([...box("Map<string, number>  가"), ...type]), []);
	assert.deepEqual(readFaults([...box("@shop/icons  가"), ...type]), []);
	assert.deepEqual(readFaults([...box("Map<string, number>, onHand  가"), ...type]), [split]);
	assert.deepEqual(readFaults([...box("onHand, available  가"), ...type]), [split]);
	assert.deepEqual(readFaults([...box("onHand,available  가"), ...type]), [split]);
	assert.deepEqual(readFaults([...box("onHand  가", "        나"), ...type]), [split]);
	assert.deepEqual(readFaults([...box("reserved  가"), ...type]), ["상자의 이름이 아래 코드에 없습니다(reserved)"]);
	assert.deepEqual(readFaults([...box("available  가", "onHand     나"), ...type]), ["상자의 이름이 코드와 다른 차례에 있습니다(onHand)"]);
});

test("the title, tags and notations keep their fixed words", () => {
	const title = "상자의 첫 줄은 명사로 끝나는 제목입니다";
	const read = "const readRow = () => 5;";
	const unknownTag = "태그는 @desc, @example, @constraint, @caution, @exception, @temporary, @ref입니다(@param)";
	const unknownUnit = "단위는 ms, sec, min, hour, day, px, byte, micro USD입니다(초)";
	const malformed = "부연 표기는 키, 콜론, 공백, 값의 차례로 적습니다";

	assert.deepEqual(readFaults([edge(), "// 재고를 반환합니다.", "//", `// ${desc}`, edge(), read]), [title]);
	assert.deepEqual(readFaults([edge(), "// 재고를 계산한다", "//", `// ${desc}`, edge(), read]), [title]);
	assert.deepEqual(readFaults([edge(), "// 재고 조회", edge(), "const onHand = 5;"]), [
		"제목만 있는 상자는 두지 않습니다. 이름 줄이나 태그 줄을 적습니다",
	]);
	assert.deepEqual(readFaults([...box(desc, "@param  가"), read]), [unknownTag]);
	assert.deepEqual(readFaults([...box(desc, desc), read]), ["@desc는 상자마다 한 줄입니다"]);
	assert.deepEqual(readFaults([...box("onHand  가 [unit: sec] [range: 1-5]"), ...type]), []);
	assert.deepEqual(readFaults([...box("onHand  가 [unit: 초] [range: 1-5]"), ...type]), [unknownUnit]);
	assert.deepEqual(readFaults([...box("onHand  가 [unit: sec] 나"), ...type]), ["부연 표기는 줄의 끝에 적습니다"]);
	assert.deepEqual(readFaults([...box("onHand  가 [min: 1]"), ...type]), ["부연 표기의 키는 unit, default, range, format입니다(min)"]);
	assert.deepEqual(readFaults([...box("onHand  가 [단위: 초]"), ...type]), ["부연 표기의 키는 unit, default, range, format입니다(단위)"]);
	assert.deepEqual(readFaults([...box("onHand  가 [default: []]"), ...type]), []);
	assert.deepEqual(readFaults([...box("onHand  가 [unit:sec]"), ...type]), [malformed]);
	assert.deepEqual(readFaults([...box("onHand  가 [unit: ]"), ...type]), [malformed]);
	assert.deepEqual(readFaults([...box("onHand  가 [단위:초]"), ...type]), [malformed]);
	assert.deepEqual(readFaults([...box("onHand  가 [sec]"), ...type]), [malformed]);
	assert.deepEqual(readFaults([...box("@desc     재고를 반환합니다.", "@example  (3) → [day]"), read]), []);
});

test("a tag line holds one sentence, and the ID of a record stands only in @ref", () => {
	const outsideRef = (id: string) => [`기록의 ID는 @ref에만 적습니다(${id})`];
	const read = "const readRow = () => 5;";

	assert.deepEqual(readFaults([...box(desc, "@caution  순서를 유지합니다. 바꾸면 누락됩니다."), read]), [
		"태그 한 줄에는 한 문장을 적습니다",
	]);
	assert.deepEqual(readFaults([...box("@desc  Keeps the order. Changing it drops rows."), read]), ["태그 한 줄에는 한 문장을 적습니다"]);
	assert.deepEqual(readFaults([...box('@desc  "저장했습니다. 확인하세요" 문구를 반환합니다.'), read]), []);
	assert.deepEqual(readFaults([...box("@constraint  간격입니다. [unit: sec]"), "const onHand = 5;"]), []);
	assert.deepEqual(readFaults([...box("onHand  재고입니다. 예약된 수를 포함합니다."), ...type]), []);
	assert.deepEqual(readFaults([...box(desc, "@ref   ACQ-226, D4343, N2012"), read]), []);
	assert.deepEqual(readFaults([...box("onHand  재고입니다 (ACQ-226)."), ...type]), outsideRef("ACQ-226"));
	assert.deepEqual(readFaults([...box("@desc  D4343에 따라 재고를 반환합니다."), read]), outsideRef("D4343"));
	assert.deepEqual(
		readFaults([...box("onHand     `ACQ-226` 형식입니다.", "available  SHA-256, UTF-8, GPT-4, CVE-2024, D3, R108입니다."), ...type]),
		[],
	);
	assert.deepEqual(readFaults([...box("onHand  가 [format: ABC-123]"), ...type]), []);
});

test("a row ends within 140 columns, with Korean letters as two", () => {
	const wide = readFaults([...box(`onHand  ${"가".repeat(65)}`), ...type]);

	assert.deepEqual(readFaults([...box(`onHand  ${"가".repeat(64)}`), ...type]), []);
	assert.deepEqual(wide, ["한 줄은 들여 쓴 칸을 포함해 140열까지입니다(141열)"]);
});

test("--fix aligns a box and keeps its words", () => {
	const file = path.join(workDir, "fix.ts");
	const short = `// ${"-".repeat(40)}`;
	writeFileSync(
		file,
		[short, "// 재고 조회", "// @ref ACQ-1", "// @desc 재고를 반환합니다.", short, "const readRow = () => 5;", ""].join("\n"),
	);

	assert.equal(runCheck([file]).status, 1);
	assert.equal(runCheck(["--fix", file]).status, 0);
	assert.deepEqual(readFileSync(file, "utf8").split("\n"), [
		edge(),
		"// 재고 조회",
		"//",
		"// @desc  재고를 반환합니다.",
		"// @ref   ACQ-1",
		edge(),
		"const readRow = () => 5;",
		"",
	]);
});

test("--fix puts a blank line over a box and keeps the byte order mark and the line endings", () => {
	const file = path.join(workDir, "fix-lines.ts");
	const short = `// ${"-".repeat(40)}`;
	const rows = [short, "// 재고 조회", "// @desc 재고를 반환합니다.", short, "const readRow = () => 5;"];
	const fixed = [edge(), "// 재고 조회", "//", "// @desc  재고를 반환합니다.", edge(), "const readRow = () => 5;"];
	writeFileSync(file, `\ufeff${[...rows, ...rows, ""].join("\r\n")}`);

	assert.equal(runCheck(["--fix", file]).status, 0);
	assert.equal(readFileSync(file, "utf8"), `\ufeff${[...fixed, "", ...fixed, ""].join("\r\n")}`);
});

test("a CSS file has one box at its top with closed lines of one width", () => {
	const line = (text: string): string => `/* ${text}${" ".repeat(boxWidth - 6 - text.length - (text.match(/[가-힣]/g)?.length ?? 0))} */`;
	const cssEdge = `/* ${"-".repeat(boxWidth - 6)} */`;
	const css = [cssEdge, line("재고 행의 스타일"), line(""), line("row__root  최상단에 고정됩니다."), cssEdge];
	const rule = [".row__root {", "\tposition: sticky;", "}"];
	const ragged = css.map((text) => text.replace(/ +\*\/$/, " */"));

	assert.deepEqual(readFaults([...css, ...rule], "body.css"), []);
	assert.deepEqual(readFaults([...rule, "", ...css], "body.css"), [
		"CSS의 상자는 파일 맨 위에 하나를 둡니다",
		"상자의 이름이 아래 코드에 없습니다(row__root)",
	]);
	assert.deepEqual(readFaults([...css, "", ...css, ...rule], "body.css"), ["CSS의 상자는 파일 맨 위에 하나를 둡니다"]);
	assert.deepEqual(readFaults(["/* 고정됩니다. */", ...rule], "body.css"), [
		"CSS의 주석은 파일 맨 위의 상자에만 씁니다. 그 상자의 `@caution  사실 한 문장` 같은 태그 줄로 옮깁니다",
	]);
	assert.deepEqual(readFaults(['@charset "utf-8";', "", "/*! shop.css, MIT */", "", ...css, ...rule], "body.css"), []);
	assert.deepEqual(
		readFaults([...css, ...rule, ".a {", "\tbackground: url(http://a.com/*.png);", "}", ".b {", "\tcolor: red;", "}"], "body.css"),
		[],
	);
	const command = `node ${path.relative(repoDir, checkScript)} --fix '${path.relative(repoDir, path.join(workDir, "body.css"))}'`;

	assert.deepEqual(readFaults([...ragged, ...rule], "body.css"), [
		`상자의 폭, 열, 줄의 차례가 맞지 않습니다. \`${command}\`로 ${boxWidth}열에 맞춥니다`,
	]);
});
