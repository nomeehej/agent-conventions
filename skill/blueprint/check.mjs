import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {join} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계서 검사
//
// 설계서는 고정폭 글꼴로 읽는 txt다. 이 스크립트는 설계서를 만들지 않고 읽기만 한다.
// 폴더의 `*.txt`에서 끊긴 참조, 어긋난 표와 상자, 남은 Fallback 표시를 찾는다.
// 미결 질의, Fallback 표시, 단계 상태도 찍는다. 패키지 의존이 없다.
//
// node check.mjs <폴더> → 요약과 문제를 찍는다. 문제가 있으면 종료 코드 1
// node check.mjs <폴더> --align → 격자 표와 제목 상자를 다시 맞춰 파일에 쓴다
// ----------------------------------------------------------------------------------------
const failCode = 1;
const pageWidth = 120;
const boxInner = pageWidth - 2;
const literalIndent = "    ";
const hexBase = 16;
const codeDigits = 4;
const openWords = ["Needs answer", "Waiting on BE", "Waiting on plan", "User decides"];
const namePattern = /^\[ .+ \]$/;
const numberPattern = /^([IVX]+(?:\.\d+)?)\.?\s+(.+)$/;
const fileRefPattern = /`([\w.-]+\.(?:txt|md))` \[([^[\]]+)\]/g;
const refPattern = /(Fallback )?\[([^[\]\s][^[\]]*)\]/g;
const scenarioIn = /\b([A-Z]{2,})-\d{3}\b/g;
const scenarioWhole = /^[A-Z]{2,}-\d{3}$/;

// ----------------------------------------------------------------------------------------
// 글자 폭
//
// 쓸 수 있는 글자는 인쇄되는 ASCII와 두 칸으로 세는 범위의 글자다.
// 두 칸 범위는 한글 음절과 자모, 한자, 가나, 전각 글자다.
// 그 밖의 글자는 글꼴에 따라 칸 수가 달라 표의 칸이 어긋난다.
// 화살표, 선 글자, 도형, 가운뎃점, 줄표, ≤, ℃, é, 그림 문자가 여기에 든다.
// ----------------------------------------------------------------------------------------
const wideChar =
	/[\u1100-\u115F\u3041-\u3096\u3099-\u30FF\u3131-\u318E\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7A3\uF900-\uFAFF\uFF01-\uFF60\uFFE0-\uFFE6\u{20000}-\u{3FFFD}]/u;
const isOddChar = (char) => !(/[ -~]/.test(char) || wideChar.test(char));

// ----------------------------------------------------------------------------------------
// 칸 폭, 표의 칸, 백틱 밖 글
//
// width("쿠폰 ab") → 7
// cellsOf("| 번호 | 구역 |") → ["번호", "구역"]
// bare("`a[0]` [Filter bar]") → " [Filter bar]"
// pad("", 2) → "  "
// ----------------------------------------------------------------------------------------
const width = (text) => [...text].reduce((sum, char) => sum + (wideChar.test(char) ? 2 : 1), 0);
const pad = (text, size) => text + " ".repeat(Math.max(0, size - width(text)));
const bare = (text) => text.replace(/`[^`]*`/g, "");
const cellsOf = (line) =>
	line
		.trimEnd()
		.replace(/^\||\|$/g, "")
		.split("|")
		.map((cell) => cell.trim());
const lower = (text) => text.toLowerCase();

// ----------------------------------------------------------------------------------------
// 읽기
//
// 첫 칸이 `=`인 줄이 이어지면 대분류나 문서 제목 상자다. 첫 줄은 `=`만으로 된 줄이다.
// `+---+` 줄에서 시작해 첫 칸이 `+`나 `|`인 줄이 이어지면 격자 표다. 그 줄로 시작하지 않는
// 문장은 표가 아니다. `=`가 없고 줄마다 테두리 글자가 둘뿐이면 중분류 상자로 본다.
// 네 칸 들여 쓴 흐름과 트리는 첫 칸이 빈칸이라 어디에도 들지 않는다.
// 표는 이름 줄과 앞의 마지막 상자를 함께 기억한다. 이름 줄과 표 사이의 문장은 건너뛴다.
// 줄바꿈은 LF와 CRLF를 함께 읽고 BOM은 뗀다.
// ----------------------------------------------------------------------------------------
const isBorder = (line) => /^(=+|\+-*\+?)\s*$/.test(line);
const isGridEdge = (line) => /^\+[-=]+(\+[-=]+)*\+\s*$/.test(line);
const isSentence = (line) => !/^(\s|- |[=+|])/.test(line);
const sideText = (line) => line.trimEnd().slice(1).replace(/[=|]$/, "").trim();
const isBoxRun = (run) =>
	run.lines[0].startsWith("+") &&
	run.lines.every((line) => !line.includes("=") && [...line].filter((char) => char === line[0]).length === 2);

const boxOf = (run) => {
	const title =
		run.lines
			.filter((line) => !isBorder(line))
			.map(sideText)
			.find(Boolean) ?? "";
	const [, number = "", name = title] = title.match(numberPattern) ?? [];
	return {...run, kind: "box", style: run.lines[0][0], title, number, name};
};

const tableOf = (run, lines) => {
	const rows = run.lines.flatMap((line, index) => (line.startsWith("|") ? [{n: run.start + index + 1, cells: cellsOf(line)}] : []));
	const above = lines.slice(0, run.start).findLast((line) => line.trim() !== "" && (namePattern.test(line) || !isSentence(line))) ?? "";
	return {...run, kind: "table", rows, body: rows.slice(1), label: namePattern.test(above) ? above : ""};
};

const runsOf = (lines) => {
	const runs = [];
	for (const [index, line] of lines.entries()) {
		const kind = (line.startsWith("=") && "major") || ((line.startsWith("+") || line.startsWith("|")) && "grid");
		const last = runs.at(-1);
		if (kind && last?.kind === kind && last.start + last.lines.length === index) last.lines.push(line);
		else if (kind === "major" || isGridEdge(line)) runs.push({kind, start: index, lines: [line]});
	}
	return runs.filter((run) => run.kind === "grid" || /^=+$/.test(run.lines[0]));
};

const countOf = (line) => (line.startsWith("+") ? line.trimEnd().split("+").length - 2 : cellsOf(line).length);
const unevenLine = (table) => table.lines.findIndex((line) => countOf(line) !== countOf(table.lines[0]));

const readDoc = (dir, file) => {
	const text = readFileSync(join(dir, file), "utf8").replace(/^\uFEFF/, "");
	const lines = text.split(/\r?\n/);
	const blocks = [];
	for (const run of runsOf(lines)) {
		const block = run.kind === "major" || isBoxRun(run) ? boxOf(run) : tableOf(run, lines);
		block.box = block.kind === "table" ? blocks.findLast((item) => item.kind === "box") : undefined;
		blocks.push(block);
	}
	const boxes = blocks.filter((block) => block.kind === "box");
	const tables = blocks.filter((block) => block.kind === "table" && unevenLine(block) < 0);
	const crlf = text.split("\n").findIndex((line) => line.endsWith("\r"));
	return {file, lines, crlf, blocks, boxes, tables, names: new Set(boxes.map((box) => lower(box.name)))};
};

// ----------------------------------------------------------------------------------------
// 질의 카드, Fallback 표시, 구현 단계
//
// 질의 카드는 `[ 질의 정보 ]` 표가 있는 상자다. 상자 이름이 질의 id다.
// 상태가 미결 낱말로 시작하면 미결이고 아니면 닫힌 질의다.
// 구현 단계는 표 머리에 `단계`, `선행 단계`, `상태`가 있는 표의 행이다.
// 첫 칸이 빈 줄은 윗줄에 이어지는 줄이라 건너뛴다. 칸 수가 줄마다 다른 표는 읽지 않는다.
// ----------------------------------------------------------------------------------------
const valueOf = (table, key) => table.body.find((row) => row.cells[0] === key)?.cells[1];

const cardsOf = (doc) =>
	doc.tables
		.filter((table) => table.label === "[ 질의 정보 ]" && table.box)
		.map((table) => {
			const status = valueOf(table, "상태") ?? "";
			const isOpen = openWords.some((word) => status.startsWith(word));
			return {doc, id: table.box.name, n: table.box.start + 1, status, isOpen, hasFallback: valueOf(table, "Fallback") !== undefined};
		});

const marksOf = (doc) =>
	doc.lines.flatMap((line, index) => [...bare(line).matchAll(/Fallback \[([^[\]]+)\]/g)].map((match) => ({n: index + 1, id: match[1]})));

const stagesOf = (doc) =>
	doc.tables.flatMap((table) => {
		const [stage, deps, state] = ["단계", "선행 단계", "상태"].map((head) => table.rows[0]?.cells.indexOf(head));
		if ([stage, deps, state].includes(-1)) return [];
		return table.body
			.filter((row) => row.cells[0] !== "")
			.map((row) => ({
				n: row.n,
				id: row.cells[stage],
				deps: row.cells[deps].split(",").flatMap((dep) => (dep.trim() === "-" || dep.trim() === "" ? [] : [dep.trim()])),
				state: row.cells[state],
			}));
	});

// ----------------------------------------------------------------------------------------
// 다시 맞춘 표와 상자
//
// 표는 칸마다 가장 넓은 칸에 맞추고 칸 안쪽 좌우에 빈칸 하나를 둔다.
// 가로줄은 있던 자리에 두고 `=`가 있던 줄은 `+===+`로 다시 긋는다.
// 상자는 줄 수를 지키고 120칸으로 다시 그린다. 제목의 왼쪽 여백은 남는 칸의 절반을
// 내림한 값이다. 칸 수가 줄마다 다른 표는 다시 그리면 칸이 사라지므로 맞추지 않는다.
// ----------------------------------------------------------------------------------------

const alignTable = (table) => {
	if (table.rows.length === 0) return table.lines;
	const sizes = table.rows[0].cells.map((_, c) => Math.max(...table.rows.map((row) => width(row.cells[c]))));
	return table.lines.map((line, index) => {
		const row = table.rows.find((item) => item.n === table.start + index + 1);
		if (row) return `| ${row.cells.map((cell, c) => pad(cell, sizes[c])).join(" | ")} |`;
		const fill = line.includes("=") ? "=" : "-";
		return `+${sizes.map((size) => fill.repeat(size + 2)).join("+")}+`;
	});
};

const alignBox = (box) => {
	const [edge, fill, side] = box.style === "=" ? ["=", "=", "="] : ["+", "-", "|"];
	return box.lines.map((line) => {
		if (isBorder(line)) return `${edge}${fill.repeat(boxInner)}${edge}`;
		const text = sideText(line);
		const left = Math.max(0, Math.floor((boxInner - width(text)) / 2));
		return `${side}${" ".repeat(left)}${pad(text, boxInner - left)}${side}`;
	});
};

const isSame = (lines, other) => lines.join("\n") === other.join("\n");

// ----------------------------------------------------------------------------------------
// 검사
//
// 함수마다 `[줄 번호, 문제]`의 목록을 돌려준다. `world`는 폴더의 설계서 전부다.
// 표는 이름 줄과 머리 아래의 `+===+` 줄이 있어야 한다.
// 참조는 백틱 밖의 `[이름]`과 `` `파일` [이름] ``이다. 이름 줄, 네 칸 들여 쓴 줄,
// `Fallback [id]`는 참조 검사에서 뺀다. `Fallback [id]`는 질의 카드 검사가 본다.
// 질의 카드와 시나리오 ID는 폴더 전체에서 찾는다. 프로젝트 질의의 표시는 화면 파일에 있다.
// 같은 파일 안에서 겹친 질의 id는 절 이름 검사가 알린다.
// ----------------------------------------------------------------------------------------
const lineFaults = (doc) => [
	...(doc.crlf >= 0 ? [[doc.crlf + 1, "줄바꿈이 CRLF. LF로 바꿈"]] : []),
	...doc.lines.flatMap((line, index) => [
		...(width(line) > pageWidth ? [[index + 1, `줄이 120칸을 넘음 (${width(line)}칸)`]] : []),
		...(/[ \t]$/.test(line) ? [[index + 1, "줄 끝에 공백"]] : []),
		...[...new Set([...line].filter(isOddChar))].map((char) => {
			const code = char.codePointAt(0).toString(hexBase).toUpperCase().padStart(codeDigits, "0");
			return [index + 1, `칸이 어긋나는 글자 '${char}' (U+${code}). ASCII로 바꿈`];
		}),
	]),
];

const blockFaults = (doc) =>
	doc.blocks.flatMap((block) => {
		if (block.kind === "box")
			return isSame(alignBox(block), block.lines) ? [] : [[block.start + 1, "제목 상자가 120칸 가운데 맞춤이 아님. --align으로 맞춤"]];
		const uneven = unevenLine(block);
		const ruled = block.lines
			.slice(1)
			.find((line) => line.startsWith("+"))
			?.includes("=");
		return [
			...(block.label ? [] : [[block.start + 1, "격자 표 위에 이름 줄 [ 이름 ]이 없음"]]),
			...(ruled ? [] : [[block.start + 1, "격자 표의 머리 아래에 +===+ 줄이 없음"]]),
			...(uneven >= 0 ? [[block.start + uneven + 1, `격자 표의 칸 수가 줄마다 다름 (첫 줄 ${countOf(block.lines[0])}칸)`]] : []),
			...(uneven < 0 && !isSame(alignTable(block), block.lines) ? [[block.start + 1, "격자 표의 칸 폭이 어긋남. --align으로 맞춤"]] : []),
		];
	});

const nameFaults = (doc) =>
	doc.boxes.flatMap((box, index) => {
		const first = doc.boxes.findIndex((other) => lower(other.name) === lower(box.name));
		return first < index ? [[box.start + 1, `절 이름 '${box.name}': ${doc.boxes[first].start + 1}줄에 이미 있음`]] : [];
	});

const tocFaults = (doc) => {
	const toc = doc.tables.find((table) => table.label === "[ 목차 ]");
	if (!toc) return [];
	const rows = toc.body.filter((row) => row.cells[0] !== "");
	const boxes = doc.boxes.filter((box) => box.number);
	return [...Array(Math.max(rows.length, boxes.length)).keys()].flatMap((index) => {
		const [row, box] = [rows[index], boxes[index]];
		if (!row) return [[box.start + 1, `제목 상자 '${box.title}': 목차에 없음`]];
		if (!box) return [[row.n, `목차 행 '${row.cells[0]} ${row.cells[1]}': 해당 제목 상자가 없음`]];
		const isMatch = row.cells[0] === box.number && lower(row.cells[1]) === lower(box.name);
		return isMatch ? [] : [[row.n, `목차 행 '${row.cells[0]} ${row.cells[1]}': 제목 상자는 '${box.title}' (${box.start + 1}줄)`]];
	});
};

const refFaults = (world, doc) =>
	doc.lines.flatMap((line, index) => {
		if (namePattern.test(line) || line.startsWith(literalIndent)) return [];
		const fileRefs = [...line.matchAll(fileRefPattern)].flatMap(([raw, file, name]) => {
			const target = world.get(file);
			if (!target) return [[index + 1, `${raw}: 폴더에 ${file} 파일이 없음`]];
			return target.names.has(lower(name)) ? [] : [[index + 1, `${raw}: ${file}에 그 이름의 절이 없음`]];
		});
		const refs = [...bare(line.replace(fileRefPattern, "")).matchAll(refPattern)]
			.filter((match) => !(match[1] || doc.names.has(lower(match[2]))))
			.map((match) => [index + 1, `${match[0]}: 가리키는 절이 없음`]);
		return [...fileRefs, ...refs];
	});

const cardFaults = ({cards, marked}, doc) => [
	...cards
		.filter((card) => card.doc === doc)
		.flatMap((card) => {
			const first = cards.find((item) => item.id === card.id);
			return first.doc === doc ? [] : [[card.n, `질의 id '${card.id}': ${first.doc.file}:${first.n}에 이미 있음`]];
		}),
	...marksOf(doc).flatMap((mark) => {
		const card = cards.find((item) => item.id === mark.id);
		if (!card) return [[mark.n, `Fallback [${mark.id}]: 그 id의 질의 카드가 없음`]];
		return card.isOpen ? [] : [[mark.n, `Fallback [${mark.id}]: 닫힌 질의 (${card.status}). 표시를 떼고 값을 답대로 고침`]];
	}),
	...cards
		.filter((card) => card.doc === doc && card.isOpen && card.hasFallback && !marked.has(card.id))
		.map((card) => [card.n, `미결 질의 [${card.id}]: Fallback 행이 있는데 본문에 Fallback [${card.id}] 표시가 없음`]),
];

const scenarioFaults = ({defs, scenarios}, doc) => {
	const prefixes = new Set([...scenarios.keys()].map((id) => id.slice(0, id.indexOf("-"))));
	return [
		...defs
			.filter((def) => def.doc === doc && scenarios.get(def.id) !== def)
			.map((def) => [def.n, `시나리오 ${def.id}: ${scenarios.get(def.id).doc.file}:${scenarios.get(def.id).n}에 이미 있음`]),
		...doc.lines.flatMap((line, index) =>
			[...bare(line).matchAll(scenarioIn)]
				.filter((match) => prefixes.has(match[1]) && !scenarios.has(match[0]))
				.map((match) => [index + 1, `시나리오 ${match[0]}: Scenarios 표에 없음`]),
		),
	];
};

const stageFaults = (doc) => {
	const stages = stagesOf(doc);
	return stages
		.filter((stage) => stage.state === "Ready")
		.flatMap((stage) =>
			stage.deps
				.map((dep) => [dep, stages.find((other) => other.id === dep)?.state ?? "없는 단계"])
				.filter(([, state]) => state !== "Done")
				.map(([dep, state]) => [stage.n, `단계 ${stage.id} (Ready): 선행 단계 ${dep}의 상태가 Done이 아님 (${state})`]),
		);
};

// ----------------------------------------------------------------------------------------
// 요약
//
// 파일에 적지 않는 값만 찍는다. 미결 질의와 상태, 남은 Fallback 표시, 구현 단계의 상태다.
// ----------------------------------------------------------------------------------------
const briefOf = (cards, doc) => {
	const open = cards.filter((card) => card.doc === doc && card.isOpen);
	const marks = marksOf(doc);
	const stages = stagesOf(doc);
	return [
		`${doc.file}  ${doc.boxes.find((box) => !box.number)?.title ?? ""}`,
		`  미결 질의 ${open.length}`,
		...open.map((card) => `    ${card.id}  ${card.status}`),
		`  Fallback 표시 ${marks.length}`,
		...marks.map((mark) => `    ${mark.n}  [${mark.id}]`),
		`  구현 단계 ${stages.length}`,
		...stages.map((stage) => `    ${stage.id}  ${stage.state}${stage.deps.length > 0 ? `  선행 ${stage.deps.join(", ")}` : ""}`),
	];
};

const args = process.argv.slice(2);
const dir = args.find((arg) => !arg.startsWith("--"));
const unknown = args.find((arg) => arg.startsWith("--") && arg !== "--align");
if (unknown) {
	console.error(`알 수 없는 옵션 ${unknown}. 쓰는 법: node check.mjs <폴더> [--align]`);
	process.exit(failCode);
}
if (dir && existsSync(dir) && !statSync(dir).isDirectory()) {
	console.error(`폴더가 아님: ${dir}. 설계서 파일(*.txt)이 있는 폴더를 건넵니다.`);
	process.exit(failCode);
}
const files =
	dir && existsSync(dir)
		? readdirSync(dir)
				.filter((file) => file.endsWith(".txt"))
				.sort()
		: [];
if (files.length === 0) {
	console.error("쓰는 법: node check.mjs <폴더> [--align]\n폴더에 설계서 파일(*.txt)이 있어야 합니다.");
	process.exit(failCode);
}
const world = new Map(files.map((file) => [file, readDoc(dir, file)]));
const docs = [...world.values()];

if (args.includes("--align")) {
	const skipped = [];
	for (const doc of docs) {
		const lines = [...doc.lines];
		for (const block of doc.blocks) {
			const uneven = block.kind === "table" ? unevenLine(block) : -1;
			if (uneven >= 0) skipped.push(`  ${doc.file}:${block.start + uneven + 1}  칸 수가 줄마다 다른 표라 맞추지 않음`);
			else lines.splice(block.start, block.lines.length, ...(block.kind === "box" ? alignBox(block) : alignTable(block)));
		}
		if (!isSame(lines, doc.lines)) {
			writeFileSync(join(dir, doc.file), lines.join("\n"));
			console.log(`맞춤 ${doc.file}`);
		}
	}
	console.log(`맞추지 않은 표 ${skipped.length}${skipped.length > 0 ? `\n${skipped.join("\n")}` : ""}`);
	process.exit(skipped.length > 0 ? failCode : 0);
}

const cards = docs.flatMap(cardsOf);
const marked = new Set(docs.flatMap((doc) => marksOf(doc).map((mark) => mark.id)));
const defs = docs.flatMap((doc) =>
	doc.tables
		.filter((table) => table.rows[0]?.cells[0] === "ID")
		.flatMap((table) => table.body.filter((row) => scenarioWhole.test(row.cells[0])).map((row) => ({doc, n: row.n, id: row.cells[0]}))),
);
const scenarios = new Map(defs.map((def) => [def.id, def]).reverse());
const faults = docs.flatMap((doc) =>
	[
		...lineFaults(doc),
		...blockFaults(doc),
		...nameFaults(doc),
		...tocFaults(doc),
		...refFaults(world, doc),
		...cardFaults({cards, marked}, doc),
		...scenarioFaults({defs, scenarios}, doc),
		...stageFaults(doc),
	]
		.sort((a, b) => a[0] - b[0])
		.map(([n, text]) => `${doc.file}:${n}  ${text}`),
);
for (const doc of docs) console.log(`${briefOf(cards, doc).join("\n")}\n`);
console.log(`문제 ${faults.length}${faults.length > 0 ? `\n${faults.map((fault) => `  ${fault}`).join("\n")}` : ""}`);
if (faults.length > 0) process.exit(failCode);
