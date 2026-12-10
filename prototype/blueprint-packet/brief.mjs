import {readFileSync} from "node:fs";
import {relative} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계 묶음 요약기
//
// 화면 JSON 하나를 검사하고 터미널용 요약을 찍는다. 패키지 의존이 없다.
// 단계 상태는 파일에 적지 않고 `done`, `after`, `knows`, 표시된 줄에서 매번 계산한다.
//
// node brief.mjs <묶음.json>
// node brief.mjs <묶음.json> --step <do id>
// ----------------------------------------------------------------------------------------
const failCode = 1;
const idWidth = 22;
const stateWidth = 8;
const topKeys = ["screen", "sources", "know", "ask", "decided", "do"];
const scenarioIn = /\b[A-Z]{2,}-\d{3}\b/g;
const scenarioId = /^[A-Z]{2,}-\d{3}$/;

const list = (value) => (Array.isArray(value) ? value : []);
const itemsOf = (block) => block.lines ?? block.rows ?? [];
const isObject = (item) => item !== null && typeof item === "object";
const cellsOf = (row) => row.split(" | ");
const isMarked = (item) => isObject(item) && ("ask" in item || "waits" in item);
const textOf = (item) =>
	typeof item === "string" ? item : (item.line ?? Object.values(item).find((value) => typeof value === "string") ?? "");
const byId = (items) => new Map(list(items).map((item) => [item.id, item]));

// ----------------------------------------------------------------------------------------
// 시나리오 줄
//
// `id | 구역 | 태그 | 문장` 네 칸이다. 칸 앞뒤 공백은 정렬용이라 버린다.
//
// parseScenario("CPL-001 | filter | high | 조회를 누르면") → {id: "CPL-001", at: "filter", tags: "high", text: "조회를 누르면"}
// ----------------------------------------------------------------------------------------
const parseScenario = (line) => {
	const [id, at, tags, ...text] = String(line)
		.split("|")
		.map((cell) => cell.trim());
	return {id, at, tags, text: text.join(" | ")};
};

// ----------------------------------------------------------------------------------------
// 검사
//
// 참조가 풀리는지, id가 겹치지 않는지, 표시한 줄이 질문이나 대기를 가리키는지 본다.
// 문제는 JSON 경로와 함께 모아 한 번에 돌려주고, 하나라도 있으면 호출한 쪽이 종료 코드 1로 끝낸다.
// ----------------------------------------------------------------------------------------
const collectIds = (items, name, fail) => {
	const seen = new Set();
	list(items).forEach((item, index) => {
		if (!item.id) fail(`${name}[${index}]`, "id가 없음");
		else if (seen.has(item.id)) fail(`${name}[${index}].id`, `id가 겹침 "${item.id}"`);
		seen.add(item.id);
	});
	return seen;
};

const checkKnow = (packet, ctx) => {
	const {fail, knowIds, askById, scenarioIds} = ctx;
	list(packet.know).forEach((block, b) => {
		const kind = block.lines ? "lines" : "rows";
		if (Boolean(block.lines) === Boolean(block.rows)) fail(`know[${b}]`, "lines와 rows 중 하나만 있어야 함");
		if (block.rows && typeof block.cols !== "string") fail(`know[${b}].cols`, "rows에는 cols가 있어야 함");
		const cellCount = cellsOf(block.cols ?? "").length;
		list(itemsOf(block)).forEach((item, i) => {
			const path = `know[${b}].${kind}[${i}]`;
			if (typeof item !== "string" && !isObject(item)) {
				fail(path, "줄은 문자열이나 객체여야 함");
				return;
			}
			if (isObject(item) && kind === "lines" && typeof item.line !== "string") fail(path, "줄 객체에 line이 없음");
			if (kind === "rows" && (typeof item !== "string" || cellsOf(item).length !== cellCount)) {
				fail(path, `칸 수가 cols와 다름 (cols ${cellCount}칸)`);
			}
			if (isObject(item) && item.at !== undefined && !knowIds.has(item.at)) fail(`${path}.at`, `know 블록이 없음 "${item.at}"`);
			for (const id of JSON.stringify(item).match(scenarioIn) ?? []) {
				if (!scenarioIds.has(id)) fail(path, `시나리오가 없음 "${id}"`);
			}
			if (!isMarked(item)) return;
			if ("ask" in item && "waits" in item) fail(path, "ask와 waits는 하나만");
			if ("waits" in item && !item.waits) fail(`${path}.waits`, "비어 있음");
			const ask = askById.get(item.ask);
			if ("ask" in item && !ask) fail(`${path}.ask`, `질문이 없음 "${item.ask}"`);
			if (ask?.answered) fail(`${path}.ask`, `이미 답한 질문 "${item.ask}". 줄의 값을 고치고 표시를 지울 것`);
		});
	});
};

const checkAsk = (packet, ctx) => {
	const {fail, knowIds, stepIds} = ctx;
	list(packet.ask).forEach((ask, a) => {
		const path = `ask[${a}]`;
		for (const key of ["options", "evidence", "blocks"]) if (!Array.isArray(ask[key])) fail(`${path}.${key}`, "배열이 아님");
		const optionIds = new Set(list(ask.options).map((option) => option.id));
		for (const key of ["to", "question"]) if (!ask[key]) fail(`${path}.${key}`, "비어 있음");
		for (const key of ["pick", "meanwhile"])
			if (ask[key] && !optionIds.has(ask[key])) fail(`${path}.${key}`, `선택지에 없음 "${ask[key]}"`);
		if (!knowIds.has(ask.at)) fail(`${path}.at`, `know 블록이 없음 "${ask.at}"`);
		list(ask.blocks).forEach((id, i) => {
			if (!stepIds.has(id)) fail(`${path}.blocks[${i}]`, `do 단계가 없음 "${id}"`);
		});
		if (Boolean(ask.answer) !== Boolean(ask.answered)) fail(path, "answer와 answered는 함께 있어야 함");
	});
};

const checkDo = (packet, ctx) => {
	const {fail, knowIds, stepIds} = ctx;
	const seen = new Set();
	list(packet.do).forEach((step, s) => {
		const path = `do[${s}]`;
		for (const key of ["after", "knows", "scenarios"]) if (!Array.isArray(step[key])) fail(`${path}.${key}`, "배열이 아님");
		list(step.after).forEach((id, i) => {
			if (!stepIds.has(id)) fail(`${path}.after[${i}]`, `do 단계가 없음 "${id}"`);
		});
		list(step.knows).forEach((id, i) => {
			if (!knowIds.has(id)) fail(`${path}.knows[${i}]`, `know 블록이 없음 "${id}"`);
		});
		list(step.scenarios).forEach((line, i) => {
			const scenario = parseScenario(line);
			if (!scenarioId.test(scenario.id) || !scenario.text) fail(`${path}.scenarios[${i}]`, "`id | 구역 | 태그 | 문장` 꼴이 아님");
			if (seen.has(scenario.id)) fail(`${path}.scenarios[${i}]`, `시나리오 id가 겹침 "${scenario.id}"`);
			seen.add(scenario.id);
			if (!knowIds.has(scenario.at)) fail(`${path}.scenarios[${i}]`, `know 블록이 없음 "${scenario.at}"`);
		});
		if (list(step.scenarios).length === 0 && !step.check) fail(path, "시나리오도 check도 없음");
	});
};

const check = (packet) => {
	const problems = [];
	const fail = (path, message) => {
		problems.push(`${path}: ${message}`);
	};
	for (const key of topKeys) if (!(key in packet)) fail(key, "빠진 최상위 키");
	const arrays = {know: packet.know, ask: packet.ask, decided: packet.decided, do: packet.do, "sources.items": packet.sources?.items};
	for (const [path, value] of Object.entries({
		...arrays,
		"sources.conflicts": packet.sources?.conflicts,
		"screen.summary": packet.screen?.summary,
	})) {
		if (!Array.isArray(value)) fail(path, "배열이 아님");
	}

	const knowIds = collectIds(packet.know, "know", fail);
	const stepIds = collectIds(packet.do, "do", fail);
	collectIds(packet.ask, "ask", fail);
	collectIds(packet.decided, "decided", fail);
	const scenarioIds = new Set(list(packet.do).flatMap((step) => list(step.scenarios).map((line) => parseScenario(line).id)));
	const ctx = {fail, knowIds, stepIds, scenarioIds, askById: byId(packet.ask)};

	checkKnow(packet, ctx);
	checkAsk(packet, ctx);
	checkDo(packet, ctx);
	return problems;
};

// ----------------------------------------------------------------------------------------
// 표시와 단계 상태
//
// 표시한 줄은 셋 중 하나다. 값을 적어 둔 `ask`는 가정, 값이 없는 `ask`는 미정, `waits`는 밖을 기다리는 가정이다.
// 단계는 위에서부터 첫 조건으로 정해진다.
//   done      `done` 날짜가 있음
//   blocked   `after`가 덜 끝났거나, 막는 열린 질문이 있거나, 필요한 블록에 미정 줄이 있음
//   waiting   필요한 블록에 `waits` 줄이 있음
//   ready     그 밖
// ----------------------------------------------------------------------------------------
const marksOf = (packet, knowIds) => {
	const askById = byId(packet.ask);
	const blocks = byId(packet.know);
	return knowIds.flatMap((id) =>
		itemsOf(blocks.get(id))
			.filter(isMarked)
			.map((item) => {
				const kind = item.waits || askById.get(item.ask).meanwhile ? "assumed" : "unknown";
				return {block: id, text: textOf(item), ask: item.ask, waits: item.waits, kind};
			}),
	);
};

const statusOf = (packet, step) => {
	if (step.done) return {state: "done", why: step.done};
	const steps = byId(packet.do);
	const unfinished = step.after.filter((id) => !steps.get(id).done);
	if (unfinished.length > 0) return {state: "blocked", why: `먼저 ${unfinished.join(", ")}`};
	const holding = packet.ask.filter((ask) => !ask.answered && ask.blocks.includes(step.id));
	if (holding.length > 0) return {state: "blocked", why: `질문 ${holding.map((ask) => ask.id).join(", ")}`};
	const marks = marksOf(packet, step.knows);
	const unknown = marks.filter((mark) => mark.kind === "unknown");
	if (unknown.length > 0) return {state: "blocked", why: `미정 ${unknown.map((mark) => mark.ask).join(", ")}`};
	const waits = marks.find((mark) => mark.waits);
	if (waits) return {state: "waiting", why: `${waits.waits}, 블록 ${waits.block}`};
	return {state: "ready", why: ""};
};

const touching = (packet, step) => {
	const marks = marksOf(packet, step.knows);
	return packet.ask.filter(
		(ask) => !ask.answered && (step.knows.includes(ask.at) || ask.blocks.includes(step.id) || marks.some((mark) => mark.ask === ask.id)),
	);
};

// ----------------------------------------------------------------------------------------
// 글 만들기
//
// 줄 배열을 만들어 마지막에 한 번 찍는다. 들여쓰기는 두 칸이다.
// ----------------------------------------------------------------------------------------
const optionText = (ask, id) => {
	const option = list(ask.options).find((entry) => entry.id === id);
	return option ? `${id}. ${option.text}` : "없음";
};

const askLines = (ask, full) => {
	const blocks = list(ask.blocks).length > 0 ? ask.blocks.join(", ") : "없음";
	const lines = [`  ${ask.id} (${ask.to})`, `    ${ask.question}`];
	if (full) {
		for (const option of list(ask.options))
			lines.push(`    ${option.id}${option.id === ask.pick ? " 추천" : ""}. ${option.text} → ${option.effect}`);
		for (const line of list(ask.evidence)) lines.push(`    근거 ${line}`);
	}
	lines.push(`    그동안 ${ask.meanwhile ? optionText(ask, ask.meanwhile) : "없음 (미정)"}. 막는 것 ${blocks}`);
	return lines;
};

const rowLine = (row) => row;

const mark = (item, marks) => {
	const found = marks.find((entry) => entry.text === textOf(item));
	if (!found) return "";
	if (found.kind === "unknown") return `(미정 ${found.ask}) `;
	return found.waits ? `(가정, ${found.waits} 대기) ` : `(가정, 질문 ${found.ask}) `;
};

const blockLines = (block, marks) => {
	const lines = [`  [${block.id}] ${block.title}`];
	if (block.figure) lines.push(`    그림 ${block.figure.img}. ${block.figure.alt}`);
	if (block.rows) lines.push(`    ${block.cols}`);
	for (const item of itemsOf(block)) {
		const body = block.rows ? rowLine(item) : textOf(item);
		lines.push(`    - ${mark(item, marks)}${body}`);
	}
	return lines;
};

const stepLines = (packet, step) => {
	const {state, why} = statusOf(packet, step);
	const marks = marksOf(packet, step.knows);
	const blocks = byId(packet.know);
	const lines = [`단계 ${step.id} (${state}${why ? `. ${why}` : ""})`, `  ${step.outcome}`, `  확인 ${step.check}`];
	lines.push(`  먼저 ${step.after.length > 0 ? step.after.join(", ") : "없음"}`, "", `시나리오 ${step.scenarios.length}`);
	for (const line of step.scenarios) {
		const scenario = parseScenario(line);
		lines.push(`  ${scenario.id} ${scenario.at} ${scenario.tags}. ${scenario.text}`);
	}
	lines.push("", "알 것");
	for (const id of step.knows) lines.push(...blockLines(blocks.get(id), marks));
	const asks = touching(packet, step);
	lines.push("", `이 단계에 닿는 열린 질문 ${asks.length}`);
	for (const ask of asks) lines.push(...askLines(ask, true));
	return lines;
};

const briefLines = (packet, file) => {
	const {screen, sources} = packet;
	const asks = packet.ask.filter((ask) => !ask.answered);
	const marks = marksOf(
		packet,
		packet.know.map((block) => block.id),
	);
	const statuses = packet.do.map((step) => ({step, ...statusOf(packet, step)}));
	const lines = [`${screen.name} (${screen.id}) 경로 ${screen.route}. ${screen.stage}. 작성 ${screen.created}, 수정 ${screen.revised}`];
	lines.push(...screen.summary.map((line) => `  ${line}`), "", `기준 자료 ${sources.items.length}`);
	lines.push(...sources.items.map((item) => `  ${item.id.padEnd(idWidth)} ${item.name} (${item.ver}). ${item.decides}`));
	lines.push(`  자료끼리 어긋난 것 ${sources.conflicts.length}`);
	lines.push(...sources.conflicts.map((entry) => `    ${entry.item} → ${entry.wins}`));
	lines.push("", `물을 것 ${asks.length}`, ...asks.flatMap((ask) => askLines(ask, false)));
	const assumed = marks.filter((entry) => entry.kind === "assumed");
	const unknown = marks.filter((entry) => entry.kind === "unknown");
	lines.push("", `가정 ${assumed.length}, 미정 ${unknown.length}`);
	for (const entry of marks) {
		const why = entry.waits ? `${entry.waits} 대기` : `질문 ${entry.ask}`;
		lines.push(`  ${entry.kind === "unknown" ? "미정" : "가정"} 블록 ${entry.block}. ${entry.text} (${why})`);
	}
	lines.push("", `정한 것 ${packet.decided.length}`);
	lines.push(...packet.decided.map((entry) => `  ${entry.id} ${entry.on}. ${entry.title}`));
	lines.push("", `할 것 ${packet.do.length}`);
	lines.push(
		...statuses.map(
			(entry) =>
				`  ${entry.step.id.padEnd(idWidth)} ${entry.state.padEnd(stateWidth)} ${entry.step.check}${entry.why ? ` (${entry.why})` : ""}`,
		),
	);
	const next = statuses.find((entry) => entry.state === "ready");
	const command = `node ${relative(process.cwd(), process.argv[1])} ${file} --step`;
	lines.push("", next ? `다음에 시작할 단계 ${next.step.id}. ${next.step.title}\n  ${command} ${next.step.id}` : "다음에 시작할 단계 없음");
	return lines;
};

// ----------------------------------------------------------------------------------------
// 진입
//
// 파일을 읽어 검사한다. 문제가 있으면 경로와 함께 찍고 종료 코드 1로 끝낸다.
// ----------------------------------------------------------------------------------------
const [file, flag, stepId] = process.argv.slice(2);

if (!file) {
	console.error("쓰는 법: node brief.mjs <묶음.json> [--step <do id>]");
	process.exit(failCode);
}

let packet;
try {
	packet = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
	console.error(`${file}: 읽지 못함. ${error.message}`);
	process.exit(failCode);
}

const problems = check(packet);
const step = flag === "--step" ? byId(packet.do).get(stepId) : undefined;
if (flag === "--step" && !step) problems.push(`--step: do 단계가 없음 "${stepId}"`);

if (problems.length > 0) {
	console.error(`${file}: 문제 ${problems.length}건`);
	for (const problem of problems) console.error(`  ${problem}`);
	process.exit(failCode);
}

console.log((step ? stepLines(packet, step) : briefLines(packet, file)).join("\n"));
