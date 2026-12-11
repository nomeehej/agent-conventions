import {existsSync, readdirSync, readFileSync, writeFileSync} from "node:fs";
import {basename, join} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계 묶음 검사
//
// 설계 묶음은 손으로 쓰는 Markdown이다. 이 스크립트는 묶음을 만들지 않고 읽기만 한다.
// 폴더의 `*.md`(README 제외)에서 끊긴 참조와 어긋난 표시를 찾는다.
// 열린 질문, 가정과 미정인 줄, 단계 상태도 찍는다. 이 값들은 파일에 적지 않는다.
// 패키지 의존이 없다. 스크립트 없이도 묶음은 그대로 읽고 쓴다.
//
// node check.mjs <폴더> → 요약을 찍는다. 문제가 있으면 종료 코드 1
// node check.mjs <폴더> --align → 표의 칸 폭을 맞춰 파일에 다시 쓴다
// ----------------------------------------------------------------------------------------
const failCode = 1;
const minDash = 3;
const gap = 2;
const stateSize = "blocked".length + gap;
const slug = "[a-z][a-z0-9-]*";
const refPattern = new RegExp(`(?<![\\w@])@(${slug})(?:/(${slug}))?`, "g");
const headPattern = new RegExp(`^### (?:@(${slug})(?=\\s|$))?\\s*(.*)$`);
const holePattern = /^\s*- \((가정|미정) ([^)]+)\)/;
const datePattern = /^\d{4}-\d{2}-\d{2}(?!\d)/;
const rulePattern = /^:?-+:?$/;
const rowPattern = /^( {0,3})\|/;
const scenarioIn = /\b([A-Z]{2,})-\d{3}\b/g;
const scenarioWhole = /^[A-Z]{2,}-\d{3}$/;
const wideChar = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const kinds = {know: "알 것", ask: "물을 것", decided: "정한 것", do: "할 것"};

// ----------------------------------------------------------------------------------------
// 칸 너비, 표의 칸, 참조
//
// 한글과 한자는 두 칸, 나머지는 한 칸으로 센다. 표의 칸은 `\|`가 아닌 `|`에서 나눈다.
// 참조는 백틱 밖의 `@id`와 `@묶음/id`다. 백틱 안은 코드로 보고 읽지 않는다.
//
// width("쿠폰 abc") → 8
// cellsOf("| a | 나 \\| 다 |") → ["a", "나 \\| 다"]
// refsIn("@deny의 글, `@mui/x`") → [{raw: "@deny", scope: "", id: "deny"}]
// refsIn("") → []
// ----------------------------------------------------------------------------------------
const width = (text) => [...text].reduce((sum, char) => sum + (wideChar.test(char) ? 2 : 1), 0);
const pad = (text, size) => text + " ".repeat(Math.max(0, size - width(text)));
const bare = (text) => text.replace(/`[^`]*`/g, "");
const cellsOf = (line) =>
	line
		.trim()
		.replace(/^\||\|$/g, "")
		.split(/(?<!\\)\|/)
		.map((cell) => cell.trim());
const refsIn = (text) =>
	[...bare(text).matchAll(refPattern)].map((match) => ({raw: match[0], scope: match[2] ? match[1] : "", id: match[2] ?? match[1]}));

// ----------------------------------------------------------------------------------------
// 읽기
//
// 들여 쓴 이어지는 줄은 앞 항목에 붙여 한 줄로 본다. 줄 번호는 항목의 첫 줄이다.
// `## 제목`으로 종류가 바뀌고 `### @id 제목`에서 블록이 시작된다.
// 코드 블록 안의 줄은 `fenced`로 표시한다. `|`로 시작해도 표의 줄로 보지 않는다.
// ----------------------------------------------------------------------------------------
const rowsOf = (text) => {
	const rows = [];
	let isFenced = false;
	for (const [index, raw] of text.split(/\r?\n/).entries()) {
		const isFence = raw.startsWith("```");
		if (isFence) isFenced = !isFenced;
		if (!(isFenced || isFence) && /^\s+(?!- )\S/.test(raw) && rows.length > 0) rows[rows.length - 1].text += ` ${raw.trim()}`;
		else rows.push({n: index + 1, text: raw, fenced: isFenced || isFence});
	}
	return rows;
};

const readPacket = (dir, file) => {
	const rows = rowsOf(readFileSync(join(dir, file), "utf8"));
	const blocks = [];
	let kind = "";
	for (const row of rows) {
		const head = row.text.match(headPattern);
		if (row.text.startsWith("## ")) kind = row.text.slice("## ".length).trim();
		else if (head) blocks.push({id: head[1] ?? "", title: head[2], kind, n: row.n, rows: []});
		else if (blocks.length > 0 && blocks.at(-1).kind === kind) blocks.at(-1).rows.push(row);
	}
	return {name: basename(file, ".md"), file, rows, blocks, byId: new Map(blocks.map((block) => [block.id, block]))};
};

const homeOf = (world, packet, ref) => (ref.scope ? world.get(ref.scope) : packet);
const find = (world, packet, ref) => homeOf(world, packet, ref)?.byId.get(ref.id);
const nameOf = (packet, home, block) => (home === packet ? `@${block.id}` : `@${home.name}/${block.id}`);

// ----------------------------------------------------------------------------------------
// 구멍과 단계 상태
//
// `(가정 @질문)` 줄의 값은 답이 올 때까지 쓴다. `(미정 @질문)` 줄에는 값이 없다.
// `(가정 BE spec 대기)`처럼 `@` 없이 `대기`로 끝나는 줄은 물을 상대가 없다.
// 밖의 결정이 나야 값이 정해진다.
// 단계 상태는 위에서부터 첫 조건으로 정한다.
// 끝 → 먼저 할 단계 → 질문의 `막는 것` → 미정 → 대기 → ready.
// ----------------------------------------------------------------------------------------
const holesIn = (world, packet, block) =>
	block.rows.flatMap((row) => {
		const mark = row.text.match(holePattern);
		if (!mark) return [];
		const [ref] = refsIn(mark[2]);
		return [{row, kind: mark[1], ref, ask: ref ? find(world, packet, ref) : undefined, waits: ref ? "" : mark[2]}];
	});
const holesOf = (world, packet) => packet.blocks.flatMap((block) => holesIn(world, packet, block));
const itemRows = (block, label) => block.rows.filter((row) => row.text.startsWith(`- ${label} `));
const itemRefs = (block, label) => itemRows(block, label).flatMap((row) => refsIn(row.text));
const isDone = (block) => (block ? itemRows(block, "끝").length > 0 : false);
const asksOf = (packet) => packet.blocks.filter((block) => block.kind === kinds.ask);
const stepsOf = (packet) => packet.blocks.filter((block) => block.kind === kinds.do);
const heldBy = (world, home, ask) =>
	itemRows(ask, "그동안")
		.flatMap((row) => (row.text.includes("막는 것") ? refsIn(row.text.split("막는 것").at(-1)) : []))
		.map((ref) => find(world, home, ref));

const stateOf = (world, packet, step) => {
	if (isDone(step)) return ["done", ""];
	const first = itemRefs(step, "먼저").filter((ref) => !isDone(find(world, packet, ref)));
	if (first.length > 0) return ["blocked", `먼저 ${first.map((ref) => ref.raw).join(", ")}`];
	const holding = [...world.values()].flatMap((home) =>
		asksOf(home)
			.filter((ask) => heldBy(world, home, ask).includes(step))
			.map((ask) => nameOf(packet, home, ask)),
	);
	if (holding.length > 0) return ["blocked", `질문 ${holding.join(", ")}`];
	const holes = itemRefs(step, "알 것").flatMap((ref) => {
		const block = find(world, packet, ref);
		return block ? holesIn(world, homeOf(world, packet, ref), block).map((hole) => ({...hole, from: ref.raw})) : [];
	});
	const unknown = holes.filter((hole) => hole.kind === "미정");
	if (unknown.length > 0) return ["blocked", `미정 ${unknown.map((hole) => hole.ref?.raw ?? hole.waits).join(", ")}`];
	const waits = holes.find((hole) => hole.waits);
	return waits ? ["waiting", `${waits.waits}, ${waits.from}`] : ["ready", ""];
};

// ----------------------------------------------------------------------------------------
// 검사
//
// 함수마다 `[줄 번호, 문제]`의 목록을 돌려준다. `found`는 폴더 전체에서 모은 것이다.
// 묶음 전부(`world`), 시나리오 ID(`scenarios`), 표시가 달린 질문(`marked`)이 들어 있다.
// 찾는 문제는 다음과 같다.
// - 표: 칸 수가 표 머리와 다른 줄
// - 블록: `@id`가 없는 머리, 겹친 id
// - 참조: 없는 블록을 가리키는 `@id`, `할 것`의 표에 없는 시나리오 ID
// - 표시: `물을 것`에 없는 질문, 질문도 `대기`도 없는 표시, 표시한 줄이 없는 열린 질문
// - 단계: 단계가 아닌 `먼저`, `알 것` 블록이 아닌 `알 것`, 날짜가 없는 `끝`
//
// 답한 질문은 `정한 것`으로 옮긴다.
// 그 질문을 단 `(가정 …)` 줄이 남아 있으면 표시 검사에 걸린다.
// 시나리오 ID는 `할 것`의 표에 나온 머리글자(`CPL` 등)만 본다.
// 머리글자가 다른 번호는 시나리오로 보지 않는다.
// ----------------------------------------------------------------------------------------
const scenarioDefs = (packet) =>
	stepsOf(packet)
		.flatMap((block) => block.rows.filter((row) => !row.fenced && row.text.startsWith("|")).map((row) => ({row, id: cellsOf(row.text)[0]})))
		.filter((item) => scenarioWhole.test(item.id));

const tableFaults = (packet) => {
	const faults = [];
	let size = 0;
	for (const row of packet.rows) {
		const count = !row.fenced && row.text.startsWith("|") ? cellsOf(row.text).length : 0;
		if (count > 0 && size > 0 && count !== size) faults.push([row.n, `칸 수가 표 머리와 다름 (머리 ${size}칸)`]);
		if (count === 0 || size === 0) size = count;
	}
	return faults;
};

const blockFaults = (packet) => {
	const seen = new Set();
	return packet.blocks
		.filter((block) => Object.values(kinds).includes(block.kind))
		.flatMap((block) => {
			const isRepeat = seen.has(block.id);
			seen.add(block.id);
			if (!block.id) return [[block.n, "블록 머리에 @id가 없음"]];
			return isRepeat ? [[block.n, `@${block.id}가 두 번 나옴`]] : [];
		});
};

const refFaults = ({world, scenarios}, packet) => {
	const prefixes = new Set([...scenarios].map((id) => id.slice(0, id.indexOf("-"))));
	return packet.rows.flatMap((row) => [
		...refsIn(row.text)
			.filter((ref) => !find(world, packet, ref))
			.map((ref) => [row.n, `${ref.raw}가 가리키는 블록이 없음`]),
		...[...bare(row.text).matchAll(scenarioIn)]
			.filter((match) => prefixes.has(match[1]) && !scenarios.has(match[0]))
			.map((match) => [row.n, `시나리오 ${match[0]}가 할 것의 표에 없음`]),
	]);
};

const holeFaults = ({world, marked}, packet) => [
	...holesOf(world, packet).flatMap((hole) => {
		if (!hole.ref) return hole.waits.endsWith("대기") ? [] : [[hole.row.n, "표시에 질문(@id)도 `대기`도 없음"]];
		if (hole.ask?.kind === kinds.ask) return [];
		return [[hole.row.n, `${hole.ref.raw}는 물을 것에 없음. 답한 질문이면 표시를 떼고 확정한 값으로 고침`]];
	}),
	...asksOf(packet)
		.filter((ask) => !marked.has(ask))
		.map((ask) => [ask.n, `@${ask.id}를 단 (가정) 줄이나 (미정) 줄이 없음`]),
];

const stepFaults = (world, packet) =>
	stepsOf(packet).flatMap((step) => [
		...[
			["먼저", kinds.do],
			["알 것", kinds.know],
		].flatMap(([label, kind]) =>
			itemRefs(step, label)
				.filter((ref) => {
					const target = find(world, packet, ref);
					return target && (target.kind !== kind || target === step);
				})
				.map((ref) => [step.n, `${label} 줄의 ${ref.raw}는 다른 ${kind} 블록이어야 함`]),
		),
		...itemRows(step, "끝")
			.filter((row) => !datePattern.test(row.text.slice("- 끝 ".length)))
			.map((row) => [row.n, "끝 줄에 날짜(YYYY-MM-DD)가 없음"]),
	]);

const faultsOf = (found, packet) =>
	[
		...tableFaults(packet),
		...blockFaults(packet),
		...refFaults(found, packet),
		...holeFaults(found, packet),
		...stepFaults(found.world, packet),
	].map(([n, text]) => `${packet.file}:${n}  ${text}`);

// ----------------------------------------------------------------------------------------
// 요약과 표 맞춤
//
// 요약은 묶음마다 열린 질문, 가정과 미정인 줄, 단계 상태다. 파일에 적지 않는 값만 찍는다.
// `--align`은 `|`로 시작하는 줄의 묶음만 다시 쓴다. 칸 수가 줄마다 다른 표는 그대로 둔다.
// 구분 줄의 `:`은 그대로 둔다. 코드 블록 안의 줄은 건드리지 않는다.
// 세 칸까지 들여 쓴 표도 맞춘다. 들여쓰기는 표의 첫 줄을 따른다.
// ----------------------------------------------------------------------------------------
const briefOf = (world, packet) => {
	const asks = asksOf(packet);
	const holes = holesOf(world, packet);
	const steps = stepsOf(packet);
	const idSize = Math.max(0, ...steps.map((step) => width(step.id))) + gap;
	const question = (ask) => ask.rows.find((row) => row.text.trim() !== "")?.text ?? "";
	return [
		`${packet.file}  ${packet.rows[0]?.text.replace(/^# /, "") ?? ""}`,
		`  물을 것 ${asks.length}`,
		...asks.map((ask) => `    @${ask.id} ${ask.title}  ${question(ask)}`),
		`  가정 ${holes.filter((hole) => hole.kind === "가정").length}, 미정 ${holes.filter((hole) => hole.kind === "미정").length}`,
		...holes.map((hole) => `    ${hole.row.n}  ${hole.row.text.trim().slice("- ".length)}`),
		`  할 것 ${steps.length}`,
		...steps.map((step) => {
			const [state, why] = stateOf(world, packet, step);
			return `    ${pad(step.id, idSize)}${pad(state, stateSize)}${why}`.trimEnd();
		}),
	];
};

const ruleCell = (cell, size) =>
	`${cell.startsWith(":") ? ":" : ""}${"-".repeat(size - (cell.match(/:/g) ?? []).length)}${cell.endsWith(":") ? ":" : ""}`;

const alignTable = (run, indent) => {
	const rows = run.map(cellsOf);
	if (rows.some((row) => row.length !== rows[0].length)) return run;
	const isRule = (row, r) => r === 1 && row.every((cell) => rulePattern.test(cell));
	const sizes = rows[0].map((_, c) => Math.max(minDash, ...rows.filter((row, r) => !isRule(row, r)).map((row) => width(row[c]))));
	const cell = (row, r, c) => (isRule(row, r) ? ruleCell(row[c], sizes[c]) : pad(row[c], sizes[c]));
	return rows.map((row, r) => `${indent}| ${row.map((_, c) => cell(row, r, c)).join(" | ")} |`);
};

const align = (text) => {
	const eol = text.includes("\r\n") ? "\r\n" : "\n";
	const runs = [];
	let isFenced = false;
	for (const line of text.split(eol)) {
		if (line.trimStart().startsWith("```")) isFenced = !isFenced;
		const indent = isFenced ? undefined : line.match(rowPattern)?.[1];
		if (indent !== undefined && runs.at(-1)?.indent !== undefined) runs.at(-1).lines.push(line);
		else runs.push({indent, lines: [line]});
	}
	return runs.flatMap((run) => (run.indent === undefined ? run.lines : alignTable(run.lines, run.indent))).join(eol);
};

const args = process.argv.slice(2);
const dir = args.find((arg) => !arg.startsWith("--"));
const files =
	dir && existsSync(dir)
		? readdirSync(dir)
				.filter((file) => file.endsWith(".md") && file !== "README.md")
				.sort()
		: [];
if (files.length === 0) {
	console.error("쓰는 법: node check.mjs <폴더> [--align]\n폴더에 묶음 파일(*.md)이 있어야 합니다.");
	process.exit(failCode);
}
if (args.includes("--align")) {
	for (const file of files) {
		const text = readFileSync(join(dir, file), "utf8");
		if (align(text) !== text) writeFileSync(join(dir, file), align(text));
	}
	process.exit(0);
}
const world = new Map(files.map((file) => [basename(file, ".md"), readPacket(dir, file)]));
const packets = [...world.values()];
const defs = packets.flatMap((packet) => scenarioDefs(packet).map((item) => ({...item, packet})));
const scenarios = new Set(defs.map((item) => item.id));
const marked = new Set(packets.flatMap((packet) => holesOf(world, packet).map((hole) => hole.ask)));
const faults = [
	...defs
		.filter((item, index) => defs.findIndex((other) => other.id === item.id) !== index)
		.map((item) => `${item.packet.file}:${item.row.n}  시나리오 ${item.id}가 두 번 나옴`),
	...packets.flatMap((packet) => faultsOf({world, scenarios, marked}, packet)),
];
for (const packet of packets) console.log(`${briefOf(world, packet).join("\n")}\n`);
console.log(`문제 ${faults.length}${faults.length > 0 ? `\n${faults.map((fault) => `  ${fault}`).join("\n")}` : ""}`);
if (faults.length > 0) process.exit(failCode);
