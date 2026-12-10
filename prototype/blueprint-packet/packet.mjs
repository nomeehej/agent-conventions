import {deepStrictEqual} from "node:assert";
import {readdirSync, readFileSync, statSync, writeFileSync} from "node:fs";
import {basename, dirname, join} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계 묶음 도구
//
// 화면 하나나 프로젝트 하나의 설계를 담은 JSON 묶음을 검사하고, 읽는 글로 바꾸고, 글 파일을 만들고, JSON 배치를 고른다.
// 패키지 의존이 없다. 단계 상태는 파일에 적지 않고 `done`, `after`, `knows`, 표시한 줄에서 매번 계산한다.
//
// node packet.mjs <파일|폴더>                  요약. 폴더면 프로젝트 요약
// node packet.mjs <파일|폴더> --all            묶음 전체를 글로
// node packet.mjs <파일> --step <do id>       한 단계의 조각
// node packet.mjs <파일|폴더> --write          <이름>.txt를 JSON 옆에 만듦
// node packet.mjs <파일|폴더> --check          <이름>.txt가 없거나 다르면 종료 코드 1
// node packet.mjs <파일|폴더> --format         JSON을 정한 배치로 다시 씀
// ----------------------------------------------------------------------------------------
const failCode = 1;
const lineLimit = 120;
const idWidth = 22;
const stateWidth = 8;
const projectName = "project";
const recordLead = 2;
const recordMinCols = 4;
const slug = "[a-z][a-z0-9-]*";
const tokenPattern = new RegExp(`(?<![\\w@])@(${slug})(?:/(${slug}))?`, "g");
const tokenWhole = new RegExp(`^@(${slug})(?:/(${slug}))?$`);
const slugWhole = new RegExp(`^${slug}$`);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const scenarioIn = /\b[A-Z]{2,}-\d{3}\b/g;
const scenarioId = /^[A-Z]{2,}-\d{3}$/;
const wideChar = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const listNames = ["know", "ask", "decided", "do"];
const refKeys = new Set(["knows", "at", "after", "blocks", "ask", "scenarios"]);
const askerOrder = ["기획", "BE", "나"];
const modeFlags = ["--all", "--write", "--check", "--format"];
const usage = "쓰는 법: node packet.mjs <묶음.json | 폴더> [--all | --step <do id> | --write | --check | --format]";

const list = (value) => (Array.isArray(value) ? value : []);
const isObject = (item) => item !== null && typeof item === "object" && !Array.isArray(item);
const cellsOf = (row) => row.split(" | ");
const textOf = (item) => (typeof item === "string" ? item : (item.line ?? ""));
const isOpen = (ask) => !ask.answered;
const splitKey = (key) => [key.slice(0, key.indexOf("/")), key.slice(key.indexOf("/") + 1)];

// ----------------------------------------------------------------------------------------
// 칸 너비와 줄 바꿈
//
// 한글과 한자는 두 칸, 나머지는 한 칸으로 센다. 줄은 `lineLimit` 칸 안에서 공백 자리에서 바꾼다.
//
// width("쿠폰 abc") → 8
// wrap("가나 다라 마바", 6) → ["가나", "다라", "마바"]
// wrap("", 10) → [""]
// ----------------------------------------------------------------------------------------
const width = (text) => [...text].reduce((sum, char) => sum + (wideChar.test(char) ? 2 : 1), 0);
const pad = (text, size) => text + " ".repeat(Math.max(0, size - width(text)));

const wrap = (text, room) => {
	const rows = [];
	let row = "";
	for (const word of text.split(" ")) {
		const next = row ? `${row} ${word}` : word;
		if (row && width(next) > room) {
			rows.push(row);
			row = word;
		} else {
			row = next;
		}
	}
	rows.push(row);
	return rows;
};

const wrapLines = (first, rest, text) => wrap(text, lineLimit - width(first)).map((row, index) => `${index === 0 ? first : rest}${row}`);
const indented = (indent, text) => wrapLines(indent, `${indent}  `, text);
const bullet = (text) => wrapLines("    - ", "      ", text);

// ----------------------------------------------------------------------------------------
// 시나리오 줄
//
// `id | 구역 | 태그 | 문장` 네 칸이다. 칸 앞뒤 공백은 정렬용이라 버린다.
//
// parseScenario("CPL-001 | @filter | high | 조회를 누르면") → {id: "CPL-001", at: "@filter", tags: "high", text: "조회를 누르면"}
// ----------------------------------------------------------------------------------------
const parseScenario = (line) => {
	const [id, at, tags, ...text] = String(line)
		.split("|")
		.map((cell) => cell.trim());
	return {id, at, tags, text: text.join(" | ")};
};

// ----------------------------------------------------------------------------------------
// 묶음 읽기
//
// 파일 하나를 열어도 같은 폴더의 `*.json`을 모두 읽는다. 참조가 다른 묶음의 블록을 가리킬 수 있기 때문이다.
// 묶음의 이름은 파일 이름이다. `project.json`은 프로젝트 묶음이고 나머지는 `screen.id`와 같은 이름의 화면 묶음이다.
// 읽은 JSON 가운데 `project`나 `screen` 키가 있는 것만 묶음으로 센다. 읽지 못한 JSON은 `error`를 달아 둔다.
// ----------------------------------------------------------------------------------------
const indexOf = (packet) => {
	const index = new Map();
	for (const name of listNames) {
		for (const item of list(packet[name])) {
			if (isObject(item) && typeof item.id === "string" && !index.has(item.id)) index.set(item.id, {kind: name, item});
		}
	}
	return index;
};

const loadWorld = (dir) => {
	const world = new Map();
	for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
		const name = basename(file, ".json");
		const path = join(dir, file);
		try {
			const packet = JSON.parse(readFileSync(path, "utf8"));
			if (isObject(packet) && ("project" in packet || "screen" in packet))
				world.set(name, {name, file: path, packet, index: indexOf(packet), world});
		} catch (error) {
			world.set(name, {name, file: path, error: error.message, index: new Map(), world});
		}
	}
	return world;
};

// ----------------------------------------------------------------------------------------
// 참조
//
// 다른 목록이나 다른 파일의 항목을 가리키는 표기는 하나다. `@id`는 같은 파일, `@묶음/id`는 그 묶음의 항목이다.
// id는 한 파일 안에서 `know`, `ask`, `decided`, `do` 네 목록을 통틀어 겹치지 않는다.
// 풀린 참조는 `묶음/id` 꼴의 열쇠로 비교한다.
//
// lookup(entry, "@deny") → {scope: "coupon-list", id: "deny", key: "coupon-list/deny", kind: "know", item: …}
// lookup(entry, "@project/roles") → {scope: "project", id: "roles", key: "project/roles", kind: "know", item: …}
// lookup(entry, "@nothing") → {error: "참조 대상이 없음 \"@nothing\" (coupon-list.json에 id \"nothing\" 없음)"}
// ----------------------------------------------------------------------------------------
const lookup = (entry, raw) => {
	const parts = typeof raw === "string" ? tokenWhole.exec(raw) : null;
	if (!parts) return {error: `참조 꼴이 아님 ${JSON.stringify(raw)}. @id나 @묶음/id`};
	const scope = parts[2] ? parts[1] : entry.name;
	const id = parts[2] ?? parts[1];
	const target = entry.world.get(scope);
	if (!target) return {error: `묶음이 없음 "${scope}" (참조 "${raw}")`};
	if (target.error) return {error: `묶음을 읽지 못함 "${scope}" (참조 "${raw}")`};
	const found = target.index.get(id);
	if (!found) return {error: `참조 대상이 없음 "${raw}" (${scope}.json에 id "${id}" 없음)`};
	return {scope, id, key: `${scope}/${id}`, ...found};
};

const show = (scope, id, from) => (scope === from ? `@${id}` : `@${scope}/${id}`);
const showFound = (found, from) => show(found.scope, found.id, from);
const keysOf = (entry, tokens) => list(tokens).map((raw) => lookup(entry, raw).key);
const shown = (entry, tokens, from) => list(tokens).map((raw) => showFound(lookup(entry, raw), from));
const knowKeysOf = (entry) => list(entry.packet.know).map((block) => `${entry.name}/${block.id}`);

const blockOf = (entry, key) => {
	const [scope, id] = splitKey(key);
	return entry.world.get(scope).index.get(id).item;
};

// 다른 묶음의 글에 든 참조를 읽는 글의 묶음 기준으로 다시 적는다.
const rebase = (entry, from, text) =>
	text.replace(tokenPattern, (match) => {
		const found = lookup(entry, match);
		return found.error ? match : showFound(found, from);
	});

// ----------------------------------------------------------------------------------------
// 검사
//
// 참조가 풀리는지, id가 겹치지 않는지, 표시한 줄이 질문이나 대기를 가리키는지 본다.
// 문제는 JSON 경로와 함께 모아 한 번에 돌려주고, 하나라도 있으면 호출한 쪽이 종료 코드 1로 끝낸다.
// ----------------------------------------------------------------------------------------
const walkText = (value, path, visit) => {
	if (typeof value === "string") visit(value, path);
	else if (Array.isArray(value)) {
		for (const [index, item] of value.entries()) walkText(item, `${path}[${index}]`, visit);
	} else if (isObject(value)) {
		for (const [key, child] of Object.entries(value)) {
			if (!refKeys.has(key)) walkText(child, path ? `${path}.${key}` : key, visit);
		}
	}
};

const refTo = (ctx, spot) => {
	const {raw, path, kinds} = spot;
	const found = lookup(ctx.entry, raw);
	if (found.error) {
		ctx.fail(path, found.error);
		return null;
	}
	if (!kinds.includes(found.kind)) {
		ctx.fail(path, `${kinds.join(" 또는 ")} 항목이어야 함 "${raw}" (${found.kind}를 가리킴)`);
		return null;
	}
	return found;
};

const checkText = (ctx, text, path) => {
	for (const match of text.matchAll(tokenPattern)) {
		const found = lookup(ctx.entry, match[0]);
		if (found.error) ctx.fail(path, found.error);
	}
	for (const id of text.match(scenarioIn) ?? []) {
		if (!ctx.scenarioIds.has(id)) ctx.fail(path, `시나리오가 없음 "${id}"`);
	}
};

const checkMark = (ctx, item, path) => {
	if (!("ask" in item || "waits" in item)) return;
	if ("ask" in item && "waits" in item) ctx.fail(path, "ask와 waits는 하나만");
	if ("waits" in item && !item.waits) ctx.fail(`${path}.waits`, "비어 있음");
	if (!("ask" in item)) return;
	const found = refTo(ctx, {raw: item.ask, path: `${path}.ask`, kinds: ["ask"]});
	if (!found) return;
	if (found.scope !== ctx.entry.name) ctx.fail(`${path}.ask`, `질문이 다른 묶음에 있음 "${item.ask}"`);
	else if (found.item.answered) ctx.fail(`${path}.ask`, `이미 답한 질문 "${item.ask}". 줄의 값을 고치고 표시를 지울 것`);
	else ctx.marked.set(found.id, [...(ctx.marked.get(found.id) ?? []), ctx.blockId]);
};

const checkBlock = (ctx, block, b) => {
	const path = `know[${b}]`;
	ctx.blockId = block.id;
	if (typeof block.title !== "string") ctx.fail(`${path}.title`, "비어 있음");
	if (!block.lines && !block.rows) ctx.fail(path, "lines나 rows가 있어야 함");
	for (const key of ["lines", "rows"]) if (key in block && !Array.isArray(block[key])) ctx.fail(`${path}.${key}`, "배열이 아님");
	if ("figure" in block && !(isObject(block.figure) && block.figure.img && block.figure.alt))
		ctx.fail(`${path}.figure`, "img와 alt가 있어야 함");
	list(block.lines).forEach((item, i) => {
		const at = `${path}.lines[${i}]`;
		if (typeof item === "string") return;
		if (!isObject(item) || typeof item.line !== "string") {
			ctx.fail(at, "줄은 문자열이나 line이 있는 객체여야 함");
			return;
		}
		checkMark(ctx, item, at);
	});
	if (!block.rows) return;
	if (typeof block.cols !== "string") ctx.fail(`${path}.cols`, "rows에는 cols가 있어야 함");
	const count = cellsOf(String(block.cols ?? "")).length;
	list(block.rows).forEach((row, i) => {
		if (typeof row !== "string" || cellsOf(row).length !== count) ctx.fail(`${path}.rows[${i}]`, `칸 수가 cols와 다름 (cols ${count}칸)`);
	});
};

const checkKnow = (ctx) => {
	list(ctx.entry.packet.know).forEach((block, b) => {
		if (isObject(block)) checkBlock(ctx, block, b);
	});
};

const checkAskAt = (ctx, ask, path) => {
	if (!Array.isArray(ask.at) || ask.at.length === 0) ctx.fail(`${path}.at`, "비어 있음. 첫 자리는 값을 정한 줄이 있는 블록");
	list(ask.at).forEach((raw, i) => {
		const found = refTo(ctx, {raw, path: `${path}.at[${i}]`, kinds: ["know", "do"]});
		if (i === 0 && found && !ask.answered && (found.kind !== "know" || found.scope !== ctx.entry.name)) {
			ctx.fail(`${path}.at[0]`, `첫 자리는 이 묶음의 know 블록이어야 함 "${raw}"`);
		}
	});
};

const checkAskMarks = (ctx, ask, path) => {
	const marks = ctx.marked.get(ask.id) ?? [];
	const first = typeof ask.at?.[0] === "string" ? lookup(ctx.entry, ask.at[0]) : {};
	if (marks.length === 0) ctx.fail(path, `값을 정한 줄에 표시가 없음. at의 첫 블록에 {"line": …, "ask": "@${ask.id}"}가 있어야 함`);
	else if (marks.some((id) => id !== first.id)) ctx.fail(path, `표시한 줄이 at의 첫 블록이 아닌 곳에도 있음 (${marks.join(", ")})`);
};

const checkAsk = (ctx) => {
	list(ctx.entry.packet.ask).forEach((ask, a) => {
		if (!isObject(ask)) return;
		const path = `ask[${a}]`;
		for (const key of ["options", "evidence", "at", "blocks"]) if (!Array.isArray(ask[key])) ctx.fail(`${path}.${key}`, "배열이 아님");
		const optionIds = new Set(list(ask.options).map((option) => option.id));
		for (const key of ["to", "question"]) if (!ask[key]) ctx.fail(`${path}.${key}`, "비어 있음");
		for (const key of ["pick", "meanwhile"])
			if (ask[key] && !optionIds.has(ask[key])) ctx.fail(`${path}.${key}`, `선택지에 없음 "${ask[key]}"`);
		checkAskAt(ctx, ask, path);
		list(ask.blocks).forEach((raw, i) => {
			const found = refTo(ctx, {raw, path: `${path}.blocks[${i}]`, kinds: ["do"]});
			if (found && found.scope !== ctx.entry.name) ctx.fail(`${path}.blocks[${i}]`, `다른 묶음의 단계 "${raw}"`);
		});
		if (Boolean(ask.answer) !== Boolean(ask.answered)) ctx.fail(path, "answer와 answered는 함께 있어야 함");
		if (ask.answered && !datePattern.test(ask.answered)) ctx.fail(`${path}.answered`, "YYYY-MM-DD 꼴이 아님");
		if (!ask.answered) checkAskMarks(ctx, ask, path);
	});
};

const checkScenario = (ctx, line, path) => {
	const scenario = parseScenario(line);
	if (!scenarioId.test(scenario.id) || !scenario.text) ctx.fail(path, "`id | 구역 | 태그 | 문장` 꼴이 아님");
	if (ctx.seen.has(scenario.id)) ctx.fail(path, `시나리오 id가 겹침 "${scenario.id}"`);
	ctx.seen.add(scenario.id);
	refTo(ctx, {raw: scenario.at, path, kinds: ["know"]});
	checkText(ctx, scenario.text, path);
};

const checkStepAfter = (ctx, step, path) => {
	list(step.after).forEach((raw, i) => {
		const found = refTo(ctx, {raw, path: `${path}.after[${i}]`, kinds: ["do"]});
		if (found && found.id === step.id) ctx.fail(`${path}.after[${i}]`, "자기 자신을 기다림");
		if (found && found.scope !== ctx.entry.name) ctx.fail(`${path}.after[${i}]`, `다른 묶음의 단계 "${raw}"`);
	});
};

const checkDo = (ctx) => {
	ctx.seen = new Set();
	list(ctx.entry.packet.do).forEach((step, s) => {
		if (!isObject(step)) return;
		const path = `do[${s}]`;
		for (const key of ["after", "knows", "scenarios"]) if (!Array.isArray(step[key])) ctx.fail(`${path}.${key}`, "배열이 아님");
		for (const key of ["title", "outcome", "check"]) if (typeof step[key] !== "string") ctx.fail(`${path}.${key}`, "비어 있음");
		checkStepAfter(ctx, step, path);
		for (const [i, raw] of list(step.knows).entries()) refTo(ctx, {raw, path: `${path}.knows[${i}]`, kinds: ["know"]});
		for (const [i, line] of list(step.scenarios).entries()) checkScenario(ctx, line, `${path}.scenarios[${i}]`);
		if (list(step.scenarios).length === 0 && !step.check) ctx.fail(path, "시나리오도 check도 없음");
		if (step.done && !datePattern.test(step.done)) ctx.fail(`${path}.done`, "YYYY-MM-DD 꼴이 아님");
	});
};

const checkDecided = (ctx) => {
	list(ctx.entry.packet.decided).forEach((item, d) => {
		if (!isObject(item)) return;
		for (const key of ["title", "why"]) if (typeof item[key] !== "string") ctx.fail(`decided[${d}].${key}`, "비어 있음");
		if (!datePattern.test(item.on)) ctx.fail(`decided[${d}].on`, "YYYY-MM-DD 꼴이 아님");
	});
};

const checkIds = (ctx) => {
	const seen = new Map();
	for (const name of listNames) {
		list(ctx.entry.packet[name]).forEach((item, i) => {
			const path = `${name}[${i}]`;
			if (!isObject(item) || typeof item.id !== "string") ctx.fail(path, "id가 없음");
			else if (!slugWhole.test(item.id)) ctx.fail(`${path}.id`, `id는 소문자 영문, 숫자, 하이픈이어야 함 "${item.id}"`);
			else if (seen.has(item.id)) ctx.fail(`${path}.id`, `id가 겹침 "${item.id}" (${seen.get(item.id)})`);
			else seen.set(item.id, path);
		});
	}
};

const checkShape = (ctx) => {
	const {packet, name} = ctx.entry;
	const isScreen = "screen" in packet;
	const isProject = "project" in packet;
	if (isScreen === isProject) {
		ctx.fail("$", "screen과 project 중 하나만 있어야 함");
		return false;
	}
	const key = isScreen ? "screen" : "project";
	const head = packet[key];
	if (isScreen && head.id !== name) ctx.fail("screen.id", `파일 이름과 다름 "${head.id}". 파일은 ${name}.json이어야 함`);
	if (isProject && name !== projectName) ctx.fail("project", `파일 이름은 ${projectName}.json이어야 함`);
	const arrays = {[`${key}.summary`]: head.summary, know: packet.know, ask: packet.ask, decided: packet.decided, do: packet.do};
	for (const [path, value] of Object.entries(arrays)) if (!Array.isArray(value)) ctx.fail(path, "배열이 아님");
	if (isProject && !Array.isArray(head.screens)) ctx.fail("project.screens", "배열이 아님");
	if (isScreen) {
		for (const part of ["items", "conflicts", "recapture"])
			if (!Array.isArray(packet.sources?.[part])) ctx.fail(`sources.${part}`, "배열이 아님");
	}
	return true;
};

const sameHead = (item, screen) => screen.name === item.name && screen.route === item.route;

const checkRoster = (ctx) => {
	const {entry} = ctx;
	const project = entry.world.get(projectName)?.packet?.project;
	if (!project) return;
	if (entry.name !== projectName) {
		const {screen} = entry.packet;
		const item = list(project.screens).find((listed) => listed.id === screen.id);
		if (!item) ctx.fail("screen.id", `project.json의 screens에 없음 "${screen.id}"`);
		else if (!sameHead(item, screen)) ctx.fail("screen", "name, route가 project.json의 screens와 다름");
		return;
	}
	list(project.screens).forEach((item, i) => {
		const screen = entry.world.get(item.id)?.packet?.screen;
		if (!screen) ctx.fail(`project.screens[${i}]`, `화면 묶음이 없음 "${item.id}.json"`);
		else if (!sameHead(item, screen)) ctx.fail(`project.screens[${i}]`, `${item.id}.json의 name, route와 다름`);
	});
};

const check = (entry) => {
	const problems = new Set();
	const scenarioIds = new Set();
	for (const step of list(entry.packet.do)) for (const line of list(step?.scenarios)) scenarioIds.add(parseScenario(line).id);
	const ctx = {
		entry,
		scenarioIds,
		marked: new Map(),
		fail: (path, message) => {
			problems.add(`${path}: ${message}`);
		},
	};
	if (!checkShape(ctx)) return [...problems];
	checkIds(ctx);
	checkKnow(ctx);
	checkAsk(ctx);
	checkDo(ctx);
	checkDecided(ctx);
	checkRoster(ctx);
	for (const part of ["screen", "project", "sources", "know", "ask", "decided", "do"]) {
		walkText(entry.packet[part], part, (text, path) => checkText(ctx, text, path));
	}
	return [...problems];
};

// ----------------------------------------------------------------------------------------
// 표시와 단계 상태
//
// 표시한 줄은 셋 중 하나다. 값을 적어 둔 `ask`는 가정, 값이 없는 `ask`는 미정, `waits`는 밖을 기다리는 가정이다.
// 구멍은 질문 하나나 기다리는 것 하나다. 같은 구멍을 가리키는 줄이 여럿이어도 한 구멍으로 센다.
// 단계는 위에서부터 첫 조건으로 정해진다.
//   done      `done` 날짜가 있음
//   blocked   `after`가 덜 끝났거나, 막는 열린 질문이 있거나, 필요한 블록에 미정 줄이 있음
//   waiting   필요한 블록에 `waits` 줄이 있음
//   ready     그 밖
// ----------------------------------------------------------------------------------------
const markOf = (entry, item) => {
	if (!isObject(item) || !("ask" in item || "waits" in item)) return null;
	if (item.waits) return {hole: `waits:${item.waits}`, kind: "assumed", waits: item.waits};
	const ask = lookup(entry, item.ask);
	return {hole: `ask:${ask.key}`, kind: ask.item.meanwhile ? "assumed" : "unknown", ask};
};

const holesOf = (entry, keys) => {
	const found = new Map();
	for (const key of keys) {
		const home = entry.world.get(splitKey(key)[0]);
		for (const item of list(blockOf(entry, key).lines)) {
			const mark = markOf(home, item);
			if (mark && !found.has(mark.hole)) found.set(mark.hole, {...mark, key, text: textOf(item)});
		}
	}
	return [...found.values()];
};

const holeName = (hole, from) => (hole.ask ? showFound(hole.ask, from) : `${hole.waits} 대기`);
const holeKind = (hole) => (hole.kind === "unknown" ? "미정" : "가정");

const statusOf = (entry, step) => {
	if (step.done) return {state: "done", why: step.done};
	const unfinished = step.after.filter((raw) => !lookup(entry, raw).item.done);
	if (unfinished.length > 0) return {state: "blocked", why: `먼저 ${unfinished.join(", ")}`};
	const self = `${entry.name}/${step.id}`;
	const holding = entry.packet.ask.filter((ask) => isOpen(ask) && keysOf(entry, ask.blocks).includes(self));
	if (holding.length > 0) return {state: "blocked", why: `질문 ${holding.map((ask) => `@${ask.id}`).join(", ")}`};
	const holes = holesOf(entry, keysOf(entry, step.knows));
	const unknown = holes.filter((hole) => hole.kind === "unknown");
	if (unknown.length > 0) return {state: "blocked", why: `미정 ${unknown.map((hole) => holeName(hole, entry.name)).join(", ")}`};
	const waits = holes.find((hole) => hole.waits);
	if (waits) return {state: "waiting", why: `${waits.waits} 대기, ${show(...splitKey(waits.key), entry.name)}`};
	return {state: "ready", why: ""};
};

const statusesOf = (entry) => entry.packet.do.map((step) => ({step, ...statusOf(entry, step)}));

const touching = (entry, step) => {
	const keys = keysOf(entry, step.knows);
	const self = `${entry.name}/${step.id}`;
	const held = new Set(holesOf(entry, keys).flatMap((hole) => (hole.ask ? [hole.ask.key] : [])));
	const homes = new Set([entry.name, ...keys.map((key) => splitKey(key)[0])]);
	const touches = (home, ask) =>
		held.has(`${home.name}/${ask.id}`) || keysOf(home, ask.at).some((key) => keys.includes(key)) || keysOf(home, ask.blocks).includes(self);
	return [...homes].flatMap((name) => {
		const home = entry.world.get(name);
		return home.packet.ask.filter((ask) => isOpen(ask) && touches(home, ask)).map((ask) => ({home, ask}));
	});
};

// ----------------------------------------------------------------------------------------
// 글 만들기: 질문과 블록
//
// 줄 배열을 만들어 마지막에 한 번 찍는다. 들여쓰기는 두 칸이다.
// 참조는 읽는 글이 속한 묶음 기준으로 적는다. 같은 묶음이면 `@id`, 다른 묶음이면 `@묶음/id`다.
// 질문과 블록 함수는 그 항목이 속한 묶음 `home`과 읽는 글의 묶음 `from`을 받는다.
// ----------------------------------------------------------------------------------------
const optionText = (ask, id) => {
	const option = list(ask.options).find((item) => item.id === id);
	return option ? `${id}. ${option.text}` : "없음";
};

const askHead = (home, ask, from) => [
	`  ${show(home.name, ask.id, from)} (${ask.to})`,
	...indented("    ", rebase(home, from, ask.question)),
];

const askTail = (home, ask, from) => {
	const blocks = list(ask.blocks).length > 0 ? shown(home, ask.blocks, from).join(", ") : "없음";
	const places = shown(home, ask.at, from).map((place, i) => (i === 0 ? `${place} (값을 정한 줄)` : place));
	return [
		...indented("    ", `그동안 ${ask.meanwhile ? rebase(home, from, optionText(ask, ask.meanwhile)) : "없음 (미정)"}. 막는 것 ${blocks}`),
		...indented("    ", `고칠 자리 ${places.join(", ")}`),
	];
};

const askBrief = (home, ask, from) => [...askHead(home, ask, from), ...askTail(home, ask, from)];

const evidenceLine = (line) => (/^(지금|이유) = /.test(line) ? line : `근거 ${line}`);

const askFull = (home, ask, from) => {
	const options = list(ask.options).map(
		(option) => `${option.id}${option.id === ask.pick ? " 추천" : ""}. ${option.text} → ${option.effect}`,
	);
	const evidence = list(ask.evidence).map(evidenceLine);
	return [
		...askHead(home, ask, from),
		...[...options, ...evidence].flatMap((text) => indented("    ", rebase(home, from, text))),
		...askTail(home, ask, from),
	];
};

const askAnswered = (home, ask, from) => [
	`  ${show(home.name, ask.id, from)} (${ask.to}) 답함 ${ask.answered}`,
	...indented("    ", ask.question),
	...indented("    ", `답 ${ask.answer}`),
	...list(ask.evidence).flatMap((line) => indented("    ", evidenceLine(line))),
];

const markText = (home, item, from) => {
	const mark = markOf(home, item);
	return mark ? `(${holeKind(mark)} ${holeName(mark, from)}) ` : "";
};

const recordLines = (head, row, indent) => {
	const lead = head.length >= recordMinCols ? recordLead : 1;
	const labelWidth = Math.max(...head.slice(lead).map(width));
	const fields = row.slice(lead).flatMap((cell, c) => {
		if (cell === "-") return [];
		return wrapLines(`${indent}  ${pad(head[lead + c], labelWidth)}  `, `${indent}  ${" ".repeat(labelWidth)}  `, cell);
	});
	return [...wrapLines(indent, `${indent}  `, row.slice(0, lead).join(" | ")), ...fields];
};

const tableLines = (head, rows, indent) => {
	const gap = " | ";
	const widths = head.map((_, c) => Math.max(...[head, ...rows].map((row) => width(row[c]))));
	const total = width(indent) + widths.reduce((sum, size) => sum + size, 0) + gap.length * (head.length - 1);
	if (total > lineLimit) return [`${indent}${head.join(gap)}`, ...rows.flatMap((row) => recordLines(head, row, indent))];
	return [head, ...rows].map((row) => `${indent}${row.map((cell, c) => pad(cell, widths[c])).join(gap)}`.trimEnd());
};

const blockLines = (home, block, from) => {
	const view = (text) => rebase(home, from, text);
	const lines = [`  ${show(home.name, block.id, from)} ${block.title}`];
	if (block.figure) lines.push(...indented("    ", `그림 ${block.figure.img}. ${block.figure.alt}`));
	for (const item of list(block.lines)) lines.push(...bullet(`${markText(home, item, from)}${view(textOf(item))}`));
	if (block.rows)
		lines.push(
			...tableLines(
				cellsOf(block.cols),
				block.rows.map((row) => cellsOf(view(row))),
				"      ",
			),
		);
	return lines;
};

// ----------------------------------------------------------------------------------------
// 글 만들기: 단계
//
// `--step`의 조각은 단계의 머리, 시나리오, 쓰는 블록 전문, 닿는 열린 질문이다.
// 이 묶음의 쓰는 블록이 가리키지만 싣지 않은 이 묶음의 블록은 이름만 알려 준다.
// ----------------------------------------------------------------------------------------
const scenarioLines = (step) => {
	const rows = step.scenarios.map(parseScenario);
	const size = (key) => Math.max(...rows.map((row) => width(row[key])));
	return rows.flatMap((row) =>
		wrapLines(`  ${pad(row.id, size("id"))}  ${pad(row.at, size("at"))}  ${pad(row.tags, size("tags"))}  `, "      ", row.text),
	);
};

const stepHead = (entry, step) => {
	const {state, why} = statusOf(entry, step);
	const lines = [
		`단계 ${step.id} (${state}${why ? `. ${why}` : ""})`,
		...indented("  ", step.outcome),
		...indented("  ", `확인 ${step.check}`),
	];
	lines.push(
		`  먼저 ${step.after.length > 0 ? step.after.join(", ") : "없음"}`,
		"",
		`시나리오 ${step.scenarios.length}`,
		...scenarioLines(step),
	);
	return lines;
};

const leftOut = (entry, step) => {
	const keys = keysOf(entry, step.knows);
	const found = new Set();
	for (const key of keys.filter((item) => splitKey(item)[0] === entry.name)) {
		const block = blockOf(entry, key);
		for (const text of [...list(block.lines).map(textOf), ...list(block.rows)]) {
			for (const match of text.matchAll(tokenPattern)) {
				const target = lookup(entry, match[0]);
				if (target.kind === "know" && !keys.includes(target.key)) found.add(showFound(target, entry.name));
			}
		}
	}
	return [...found];
};

const stepLines = (entry, step) => {
	const lines = [...stepHead(entry, step), "", "알 것"];
	for (const key of keysOf(entry, step.knows)) {
		lines.push(...blockLines(entry.world.get(splitKey(key)[0]), blockOf(entry, key), entry.name));
	}
	const missing = leftOut(entry, step);
	if (missing.length > 0) lines.push(`이 조각에 싣지 않은 참조 ${missing.join(", ")}`);
	const asks = touching(entry, step);
	lines.push("", `이 단계에 닿는 열린 질문 ${asks.length}`);
	for (const {home, ask} of asks) lines.push(...askFull(home, ask, entry.name));
	return lines;
};

// ----------------------------------------------------------------------------------------
// 글 만들기: 요약
//
// 화면 요약은 기준 자료, 물을 것, 구멍, 정한 것, 단계 상태, 다음 단계다.
// 프로젝트 요약은 화면과 알 것의 목록, 물을 것, 정한 것이다.
// 폴더 요약은 화면마다 한 줄, 물어야 할 사람별 열린 질문, 프로젝트에서 정한 것이다.
// ----------------------------------------------------------------------------------------
const decidedHead = (item, token) => indented("  ", `${token} ${item.on}. ${item.title}`);
const decidedFull = (item, token) => [...decidedHead(item, token), ...indented("    ", item.why)];
const nextStep = (statuses) => statuses.find((item) => item.state === "ready");

const holeLines = (entry, holes) =>
	holes.flatMap((hole) =>
		indented("  ", `${holeKind(hole)} ${holeName(hole, entry.name)}. ${show(...splitKey(hole.key), entry.name)}. ${hole.text}`),
	);

const statusLine = (item) => {
	const main = `  ${pad(item.step.id, idWidth)} ${pad(item.state, stateWidth)} ${item.step.check}`;
	if (!item.why) return [main];
	if (width(`${main} (${item.why})`) <= lineLimit) return [`${main} (${item.why})`];
	return [main, `${" ".repeat(idWidth + stateWidth + 2)}   (${item.why})`];
};

const screenBrief = (entry) => {
	const {packet, name} = entry;
	const {screen, sources} = packet;
	const asks = packet.ask.filter(isOpen);
	const holes = holesOf(entry, knowKeysOf(entry));
	const statuses = statusesOf(entry);
	const lines = [`${screen.name} (${screen.id}) 경로 ${screen.route}. ${screen.stage}. 작성 ${screen.created}, 수정 ${screen.revised}`];
	lines.push(...screen.summary.map((line) => `  ${line}`), "", `기준 자료 ${sources.items.length}`);
	lines.push(...sources.items.flatMap((item) => indented("  ", `${pad(item.id, idWidth)} ${item.name} (${item.ver}). ${item.decides}`)));
	lines.push(`  자료끼리 어긋난 것 ${sources.conflicts.length}`);
	lines.push(...sources.conflicts.flatMap((item) => indented("    ", `${item.item} → ${rebase(entry, name, item.wins)}`)));
	lines.push("", `물을 것 ${asks.length}`, ...asks.flatMap((ask) => askBrief(entry, ask, name)));
	const assumed = holes.filter((hole) => hole.kind === "assumed").length;
	lines.push("", `가정 ${assumed}, 미정 ${holes.length - assumed}`, ...holeLines(entry, holes));
	lines.push("", `정한 것 ${packet.decided.length}`, ...packet.decided.flatMap((item) => decidedHead(item, show(name, item.id, name))));
	lines.push("", `할 것 ${packet.do.length}`);
	for (const item of statuses) lines.push(...statusLine(item));
	const next = nextStep(statuses);
	lines.push(
		"",
		next ? `다음에 시작할 단계 ${next.step.id}. ${next.step.title}\n  이 단계의 조각 = --step ${next.step.id}` : "다음에 시작할 단계 없음",
	);
	return lines;
};

const projectBrief = (entry) => {
	const {packet, name} = entry;
	const {project} = packet;
	const asks = packet.ask.filter(isOpen);
	const lines = [`${project.name} (${projectName}). 작성 ${project.created}`, ...project.summary.map((line) => `  ${line}`)];
	lines.push("", `화면 ${project.screens.length}`);
	const idSize = Math.max(...project.screens.map((item) => width(item.id)));
	const nameSize = Math.max(...project.screens.map((item) => width(item.name)));
	lines.push(...project.screens.map((item) => `  ${pad(item.id, idSize)}  ${pad(item.name, nameSize)}  ${item.route}`));
	const blockSize = Math.max(...packet.know.map((block) => width(block.id))) + 1;
	lines.push("", `알 것 ${packet.know.length}`, ...packet.know.map((block) => `  ${pad(`@${block.id}`, blockSize)}  ${block.title}`));
	lines.push("", `물을 것 ${asks.length}`, ...asks.flatMap((ask) => askBrief(entry, ask, name)));
	lines.push("", `정한 것 ${packet.decided.length}`, ...packet.decided.flatMap((item) => decidedHead(item, show(name, item.id, name))));
	return lines;
};

const briefLines = (entry) => (entry.packet.screen ? screenBrief(entry) : projectBrief(entry));

const allLines = (entry) => {
	const {packet, name} = entry;
	const lines = [...briefLines(entry), "", `알 것 전문 ${packet.know.length}`];
	for (const block of packet.know) lines.push(...blockLines(entry, block, name));
	const open = packet.ask.filter(isOpen);
	lines.push("", `물을 것 전문 ${open.length}`, ...open.flatMap((ask) => askFull(entry, ask, name)));
	const answered = packet.ask.filter((ask) => !isOpen(ask));
	lines.push("", `답한 것 ${answered.length}`, ...answered.flatMap((ask) => askAnswered(entry, ask, name)));
	lines.push(
		"",
		`정한 것 전문 ${packet.decided.length}`,
		...packet.decided.flatMap((item) => decidedFull(item, show(name, item.id, name))),
	);
	lines.push("", `할 것 전문 ${packet.do.length}`);
	for (const step of packet.do) lines.push("", ...stepHead(entry, step), ...indented("", `알 것 ${step.knows.join(", ") || "없음"}`));
	return lines;
};

const askersOf = (asks) =>
	[...new Set([...askerOrder, ...asks.map((item) => item.ask.to)])].filter((to) => asks.some((item) => item.ask.to === to));

const screenRow = (entry) => {
	const {screen} = entry.packet;
	const holes = holesOf(entry, knowKeysOf(entry));
	const assumed = holes.filter((hole) => hole.kind === "assumed").length;
	const next = nextStep(statusesOf(entry));
	const counts = [`질문 ${entry.packet.ask.filter(isOpen).length}`, `가정 ${assumed}`, `미정 ${holes.length - assumed}`];
	return [entry.name, screen.name, screen.route, screen.stage, ...counts, `다음 ${next ? next.step.id : "없음"}`];
};

const folderBrief = (world, entries) => {
	const project = world.get(projectName)?.packet;
	const lines = [project ? `${project.project.name} (${projectName}). 작성 ${project.project.created}` : "프로젝트 묶음 없음"];
	if (project) lines.push(...project.project.summary.map((line) => `  ${line}`));
	const screens = entries.filter((entry) => entry.packet.screen);
	const rows = screens.map(screenRow);
	const sizes = (rows[0] ?? []).map((_, c) => Math.max(...rows.map((row) => width(row[c]))));
	lines.push("", `화면 ${screens.length}`, ...rows.map((row) => `  ${row.map((cell, c) => pad(cell, sizes[c])).join("  ")}`.trimEnd()));
	const asks = entries.flatMap((entry) => entry.packet.ask.filter(isOpen).map((ask) => ({entry, ask})));
	lines.push("", `물을 것 ${asks.length}`);
	for (const to of askersOf(asks)) {
		const group = asks.filter((item) => item.ask.to === to);
		lines.push(`  ${to} ${group.length}`);
		for (const {entry, ask} of group) {
			lines.push(...indented("    ", `${show(entry.name, ask.id, "")}  ${ask.question}`));
			lines.push(...indented("      ", `그동안 ${ask.meanwhile ? optionText(ask, ask.meanwhile) : "없음 (미정)"}`));
		}
	}
	const decided = project?.decided ?? [];
	lines.push("", `프로젝트에서 정한 것 ${decided.length}`, ...decided.flatMap((item) => decidedHead(item, show(projectName, item.id, ""))));
	return lines;
};

// ----------------------------------------------------------------------------------------
// JSON 배치
//
// 값이 `lineLimit` 칸 안에 들어가면 한 줄로 쓴다. 단, 항목 목록인 키(`tallKeys`)는 항목마다 한 줄이다.
// 들여쓰기는 탭이고 한 칸을 두 칸으로 센다. 글자 값은 줄이지 않고 키 순서는 그대로 둔다.
// 값은 바뀌지 않아야 하므로 다시 읽어 같은지 확인한다.
// ----------------------------------------------------------------------------------------
const tallKeys = new Set([
	"know",
	"ask",
	"decided",
	"do",
	"lines",
	"rows",
	"options",
	"scenarios",
	"items",
	"conflicts",
	"recapture",
	"evidence",
	"summary",
	"screens",
]);
const tab = (level) => "\t".repeat(level);
const isScalar = (value) => value === null || typeof value !== "object";
const inner = (level) => lineLimit - (level + 1) * 2 - 1;

const flat = (value) => {
	if (isScalar(value)) return JSON.stringify(value);
	if (Array.isArray(value)) return value.every(isScalar) ? `[${value.map((item) => JSON.stringify(item)).join(", ")}]` : null;
	const parts = [];
	for (const [key, child] of Object.entries(value)) {
		const text = Array.isArray(child) && !child.every(isScalar) ? null : flat(child);
		if (text === null) return null;
		parts.push(`${JSON.stringify(key)}: ${text}`);
	}
	return `{${parts.join(", ")}}`;
};

const scalarRows = (items, level) => {
	const rows = [];
	let row = "";
	for (const item of items.map((entry) => JSON.stringify(entry))) {
		const next = row ? `${row}, ${item}` : item;
		if (row && (level + 1) * 2 + width(next) + 1 > lineLimit) {
			rows.push(row);
			row = item;
		} else {
			row = next;
		}
	}
	rows.push(row);
	return `[\n${rows.map((text) => `${tab(level + 1)}${text}`).join(",\n")}\n${tab(level)}]`;
};

const layout = (value, spot) => {
	const {level, room, key} = spot;
	const text = flat(value);
	if (isScalar(value)) return text;
	const tall = tallKeys.has(key) && Array.isArray(value) && value.length > 0;
	if (text !== null && !tall && width(text) <= room) return text;
	if (Array.isArray(value)) {
		if (value.length === 0) return "[]";
		if (value.every(isScalar) && !tall) return scalarRows(value, level);
		const items = value.map((item) => tab(level + 1) + layout(item, {level: level + 1, room: inner(level)}));
		return `[\n${items.join(",\n")}\n${tab(level)}]`;
	}
	const entries = Object.entries(value).map(([name, child]) => {
		const prefix = `${JSON.stringify(name)}: `;
		return tab(level + 1) + prefix + layout(child, {level: level + 1, room: inner(level) - width(prefix), key: name});
	});
	return `{\n${entries.join(",\n")}\n${tab(level)}}`;
};

const formatJson = (packet) => {
	const out = `${layout(packet, {level: 0, room: 0})}\n`;
	deepStrictEqual(JSON.parse(out), packet);
	return out;
};

// ----------------------------------------------------------------------------------------
// 진입
//
// 인자를 읽어 대상 묶음을 정한다. 문제가 있으면 파일마다 경로와 함께 찍고 종료 코드 1로 끝낸다.
// 글 파일은 `--all` 글 앞에 만든 곳을 밝히는 두 줄을 붙인다. 날짜는 넣지 않아 JSON이 같으면 글도 같다.
// ----------------------------------------------------------------------------------------
const stop = (lines) => {
	for (const line of lines) console.error(line);
	process.exit(failCode);
};

const parseArgs = (args) => {
	const options = {mode: "brief", path: undefined, stepId: undefined, extra: []};
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg === "--step" || modeFlags.includes(arg)) {
			if (options.mode !== "brief") options.extra.push(arg);
			options.mode = arg.slice(2);
			if (arg === "--step") options.stepId = args[++i];
		} else if (arg.startsWith("--") || options.path) {
			options.extra.push(arg);
		} else {
			options.path = arg;
		}
	}
	return options;
};

const isDirectory = (path) => {
	try {
		return statSync(path).isDirectory();
	} catch {
		return null;
	}
};

const readOrNull = (path) => {
	try {
		return readFileSync(path, "utf8");
	} catch {
		return null;
	}
};

const textPath = (entry) => join(dirname(entry.file), `${entry.name}.txt`);

const fileText = (entry) => {
	const head = [`${entry.name}.json에서 만든 파일입니다. 직접 고치지 않습니다.`, "고치려면 JSON을 고치고 --write로 다시 만듭니다.", ""];
	return `${[...head, ...allLines(entry)].join("\n")}\n`;
};

const formatAll = (targets) => {
	for (const entry of targets) {
		const before = readFileSync(entry.file, "utf8");
		const after = formatJson(entry.packet);
		if (before !== after) writeFileSync(entry.file, after);
		console.log(`${entry.file}: ${before === after ? "그대로" : "고침"}`);
	}
};

const problemsOf = (targets, options) =>
	targets.flatMap((entry) => {
		const found = check(entry);
		if (options.mode === "step" && !list(entry.packet.do).some((step) => step.id === options.stepId))
			found.push(`--step: do 단계가 없음 "${options.stepId}"`);
		return found.length > 0 ? [`${entry.file}: 문제 ${found.length}건`, ...found.map((problem) => `  ${problem}`)] : [];
	});

const staleOf = (targets) =>
	targets.flatMap((entry) => {
		const current = readOrNull(textPath(entry));
		if (current === null) return [`${textPath(entry)}: 없음. --write로 만들 것`];
		return current === fileText(entry) ? [] : [`${textPath(entry)}: ${entry.name}.json과 다름. --write로 다시 만들 것`];
	});

const rosterOrder = (world) => {
	const listed = list(world.get(projectName)?.packet?.project?.screens).map((item) => item.id);
	const names = [projectName, ...listed];
	return [...names, ...[...world.keys()].filter((name) => !names.includes(name))].map((name) => world.get(name)).filter(Boolean);
};

const main = () => {
	const options = parseArgs(process.argv.slice(2));
	if (!options.path || options.extra.length > 0) stop([usage]);
	const isDir = isDirectory(options.path);
	if (isDir === null) stop([`${options.path}: 읽지 못함`]);
	if (options.mode === "step" && (isDir || !options.stepId)) stop(["--step은 묶음 파일 하나와 do id가 있어야 함", usage]);

	const world = loadWorld(isDir ? options.path : dirname(options.path));
	const targets = isDir ? rosterOrder(world) : [world.get(basename(options.path, ".json"))];
	if (targets.length === 0 || targets.includes(undefined)) stop([`${options.path}: 묶음이 아님. project나 screen 키가 있는 JSON이어야 함`]);
	const broken = targets.filter((entry) => entry.error);
	if (broken.length > 0) stop(broken.map((entry) => `${entry.file}: 읽지 못함. ${entry.error}`));

	if (options.mode === "format") return formatAll(targets);
	const problems = problemsOf(targets, options);
	if (problems.length > 0) stop(problems);

	if (options.mode === "write") {
		for (const entry of targets) writeFileSync(textPath(entry), fileText(entry));
		return console.log(targets.map((entry) => `${textPath(entry)}: 만듦`).join("\n"));
	}
	if (options.mode === "check") {
		const stale = staleOf(targets);
		if (stale.length > 0) stop(stale);
		return console.log(`생성한 글 ${targets.length}개가 JSON과 같음`);
	}
	if (options.mode === "step") {
		const [entry] = targets;
		return console.log(
			stepLines(
				entry,
				entry.packet.do.find((step) => step.id === options.stepId),
			).join("\n"),
		);
	}
	if (options.mode === "all") return console.log(targets.map((entry) => allLines(entry).join("\n")).join("\n\n"));
	return console.log((isDir ? folderBrief(world, targets) : briefLines(targets[0])).join("\n"));
};

main();
