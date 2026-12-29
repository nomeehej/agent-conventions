import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {join, normalize} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계서 검사
//
// 설계서는 GitHub Flavored Markdown입니다.
// 이 스크립트는 설계서를 읽기만 하고 고치지 않습니다.
// 폴더의 `*.md`에서 끊긴 링크, 어긋난 제목과 표, 남은 Fallback 표시를 찾습니다.
// 미결 질의, Fallback 표시, 단계 상태도 찍습니다. 패키지 의존이 없습니다.
//
// node check.mjs <폴더> → 요약과 문제를 찍습니다. 문제가 있으면 종료 코드는 1입니다.
// ----------------------------------------------------------------------------------------
const failCode = 1;
const middleLevel = 3;
const openWords = ["Needs answer", "Waiting on BE", "Waiting on plan", "User decides"];
const usage = "쓰는 법: node check.mjs <폴더>";
const namePattern = /^\*\*(.+)\*\*$/;
const headingPattern = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const fencePattern = /^\s*(`{3,}|~{3,})\s*(.*)$/;
const rulePattern = /^ {0,3}(?:=+|-{2,}|(?:[-*_] *){3,})\s*$/;
const delimiterPattern = /^\|(?:\s*:?-+:?\s*\|)+\s*$/;
const numberPattern = /^(?:\d+(?:\.\d+)*|[IVX]+(?:\.\d+)?)(?:\.\s|\s)/;
const tocPattern = /^( *)- \[([^\]]+)\]\(#([^)]+)\)/;
const linkPattern = /(Fallback )?(!?)\[([^[\]]*)\]\((<[^<>]*>|[^\s()]*)\)/g;
const bracketPattern = /\[([^[\]]+)\]/g;
const tagPattern = /<(?:\/?[A-Za-z][\w-]*(?:\s[^<>]*)?\/?|!--.*)>/;
const strikePattern = /(?<!~)~(?=[^\s~])[^~]*[^\s~]~(?!~)/;
const scenarioIn = /\b([A-Z]{2,})-\d{3}\b/g;
const scenarioWhole = /^[A-Z]{2,}-\d{3}$/;

// ----------------------------------------------------------------------------------------
// 글 다루기
//
// maskOf("`a[0]` [Filter bar](#filter-bar)") → "`````` [Filter bar](#filter-bar)"
// cellsOf("| 번호 | 구역 |") → ["번호", "구역"]
// anchorOf("Loading, empty and errors") → "loading-empty-and-errors"
//
// `maskOf`는 코드와 `\[` 같은 이스케이프를 같은 길이의 백틱으로 덮습니다.
// 그래서 코드 안의 대괄호, 꺾쇠, 물결표를 문법으로 읽지 않습니다.
// ----------------------------------------------------------------------------------------
const cover = (text) => "`".repeat(text.length);
const maskOf = (line) => line.replace(/(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g, cover).replace(/\\[!-/:-@[-`{-~]/g, cover);
const cellsOf = (line) =>
	line
		.trim()
		.replace(/^\||(?<!\\)\|$/g, "")
		.split(/(?<!\\)\|/)
		.map((cell) => cell.trim());
const lower = (text) => text.toLowerCase();
const plain = (text) => lower(text.replaceAll("`", ""));
const anchorOf = (name) =>
	lower(name)
		.replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
		.replaceAll(" ", "-");
const decoded = (text) => {
	try {
		return decodeURIComponent(text);
	} catch {
		return text;
	}
};

// ----------------------------------------------------------------------------------------
// 읽기
//
// 코드 블록 안의 줄은 `bare`에서 빈 줄이 됩니다. 제목, 표, 링크는 `bare`에서 찾습니다.
// 표는 `|`로 시작하는 줄이 이어진 묶음입니다. 첫 줄이 표 머리, 둘째 줄이 구분 줄입니다.
// 표와 코드 블록은 바로 앞의 글이 있는 줄이 이름 줄이면 그 이름을 `label`로 기억합니다.
// 표는 앞의 마지막 제목도 `heading`으로 기억합니다.
// 겹친 제목의 앵커에는 GitHub처럼 뒤에 `-1`, `-2`를 붙입니다.
// 줄바꿈은 LF와 CRLF를 함께 읽고 BOM은 뗍니다.
// ----------------------------------------------------------------------------------------
const fencesOf = (lines) => {
	const fences = [];
	for (const [index, line] of lines.entries()) {
		const [, mark, info] = line.match(fencePattern) ?? [];
		const last = fences.at(-1);
		if (last && last.end === undefined) {
			if (mark?.startsWith(last.mark) && info === "") last.end = index;
		} else if (mark) fences.push({start: index, mark, info});
	}
	return fences;
};

const headingsOf = (bare) => {
	const seen = new Map();
	return bare.flatMap((line, index) => {
		const [, marks, name] = line.match(headingPattern) ?? [];
		if (!marks) return [];
		const anchor = anchorOf(name);
		const count = seen.get(anchor) ?? 0;
		seen.set(anchor, count + 1);
		return [{start: index, level: marks.length, name, anchor: count === 0 ? anchor : `${anchor}-${count}`}];
	});
};

const labelAt = (lines, start) => {
	const above = lines.slice(0, start).findLast((line) => line.trim() !== "") ?? "";
	return above.trimEnd().match(namePattern)?.[1] ?? "";
};

const tablesOf = (lines, bare, headings) => {
	const runs = [];
	for (const [index, line] of bare.entries()) {
		if (!line.startsWith("|")) continue;
		const last = runs.at(-1);
		if (last && last.start + last.lines.length === index) last.lines.push(line);
		else runs.push({start: index, lines: [line]});
	}
	return runs.map((run) => {
		const isRuled = delimiterPattern.test(run.lines[1] ?? "");
		const rows = run.lines.map((line, index) => ({n: run.start + index + 1, cells: cellsOf(line)}));
		const uneven = rows.find((row) => row.cells.length !== rows[0].cells.length);
		const heading = headings.findLast((item) => item.start < run.start);
		return {...run, isRuled, uneven, heading, head: rows[0].cells, body: rows.slice(isRuled ? 2 : 1), label: labelAt(lines, run.start)};
	});
};

const readDoc = (dir, file) => {
	const text = readFileSync(join(dir, file), "utf8").replace(/^\uFEFF/, "");
	const lines = text.split(/\r?\n/);
	const fences = fencesOf(lines);
	const bare = lines.map((line, index) =>
		fences.some((fence) => fence.start <= index && index <= (fence.end ?? lines.length)) ? "" : line,
	);
	const headings = headingsOf(bare);
	const tables = tablesOf(lines, bare, headings);
	const crlf = text.split("\n").findIndex((line) => line.endsWith("\r"));
	const sound = tables.filter((table) => table.isRuled && !table.uneven);
	return {
		file,
		lines,
		crlf,
		fences,
		masked: bare.map(maskOf),
		headings,
		tables,
		sound,
		anchors: new Map(headings.map((item) => [item.anchor, item])),
	};
};

// ----------------------------------------------------------------------------------------
// 질의 카드, Fallback 표시, 구현 단계
//
// 질의 카드는 이름 줄이 `질의 정보`인 표가 있는 제목입니다. 제목이 질의 id입니다.
// 상태가 미결 낱말로 시작하면 미결이고 아니면 닫힌 질의입니다.
// 구현 단계는 표 머리에 `단계`, `선행 단계`, `상태`가 있는 표의 행입니다.
// 첫 칸이 빈 행은 윗행에 이어지는 행이라 건너뜁니다.
// 구분 줄이 없거나 칸 수가 다른 표는 읽지 않습니다.
// ----------------------------------------------------------------------------------------
const valueOf = (table, key) => table.body.find((row) => row.cells[0] === key)?.cells[1];

const cardsOf = (doc) =>
	doc.sound
		.filter((table) => table.label === "질의 정보" && table.heading)
		.map((table) => {
			const status = valueOf(table, "상태") ?? "";
			const isOpen = openWords.some((word) => status.startsWith(word));
			return {
				doc,
				id: table.heading.name,
				n: table.heading.start + 1,
				status,
				isOpen,
				hasFallback: valueOf(table, "Fallback") !== undefined,
			};
		});

const linksOf = (doc) =>
	doc.masked.flatMap((line, index) =>
		[...line.matchAll(linkPattern)].map((match) => {
			const [raw, fallback, image, text, target] = match;
			const [path, ...anchor] = target.replace(/^<|>$/g, "").split("#");
			const from = match.index + raw.indexOf("[") + 1;
			return {
				n: index + 1,
				isFallback: Boolean(fallback),
				isImage: Boolean(image),
				text: doc.lines[index].slice(from, from + text.length),
				target,
				path: decoded(path),
				anchor: decoded(anchor.join("#")),
			};
		}),
	);

const marksOf = (doc) => linksOf(doc).flatMap((link) => (link.isFallback && link.anchor ? [{n: link.n, id: link.anchor}] : []));

const stagesOf = (doc) =>
	doc.sound.flatMap((table) => {
		const [stage, deps, state] = ["단계", "선행 단계", "상태"].map((head) => table.head.indexOf(head));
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
// 검사
//
// 함수마다 `[줄 번호, 문제]`의 목록을 돌려줍니다. `world`는 폴더의 설계서 전부입니다.
// 링크를 뺀 줄에서 주소 없는 대괄호, HTML 태그, 물결표를 봅니다.
// 체크 상자와 각주는 뺍니다.
// 물결표는 GitHub처럼 양옆에 글이 붙은 둘 사이를 취소선으로 읽습니다. 표는 칸마다 봅니다.
// ----------------------------------------------------------------------------------------
const lineFaults = (doc) => [
	...(doc.crlf >= 0 ? [[doc.crlf + 1, "줄바꿈이 CRLF. LF로 바꿈"]] : []),
	...doc.lines.flatMap((line, index) => (/[ \t]$/.test(line) ? [[index + 1, "줄 끝에 공백"]] : [])),
	...doc.masked.flatMap((line, index) => {
		const text = line.replace(linkPattern, "");
		const names = [...text.matchAll(bracketPattern)].map((match) => match[1]).filter((name) => !/^(?:[ xX]|\^.*)$/.test(name));
		const parts = line.startsWith("|") ? text.split("|") : [text];
		return [
			...(rulePattern.test(line) ? [[index + 1, "가로줄이나 밑줄 제목. 지움"]] : []),
			...names.map((name) => [index + 1, `[${name}]: 주소가 없는 대괄호. [이름](#앵커)로 고침`]),
			...(tagPattern.test(text) ? [[index + 1, `HTML 태그 ${text.match(tagPattern)[0]}. 지우거나 백틱으로 감쌈`]] : []),
			...(parts.some((part) => strikePattern.test(part)) ? [[index + 1, "물결표 둘 사이가 취소선으로 그려짐. 하나만 남김"]] : []),
		];
	}),
];

const fenceFaults = (doc) =>
	doc.fences.flatMap((fence) => [
		...(fence.end === undefined ? [[fence.start + 1, "코드 블록이 닫히지 않음"]] : []),
		...(fence.info === "" ? [[fence.start + 1, "코드 블록에 언어가 없음. mermaid, text, bash 가운데 하나를 적음"]] : []),
		...(labelAt(doc.lines, fence.start) === "" ? [[fence.start + 1, "코드 블록 앞에 이름 줄 **이름**이 없음"]] : []),
	]);

const headingFaults = (doc) => {
	const titles = doc.headings.filter((heading) => heading.level === 1);
	const sections = doc.headings.filter((heading) => heading.level > 1);
	const firstLine = doc.lines.findIndex((line) => line.trim() !== "");
	const firstMajor = sections.findIndex((heading) => heading.level === 2);
	return [
		...(titles[0]?.start === firstLine ? [] : [[firstLine + 1, "첫 줄이 문서 제목 `# 제목`이 아님"]]),
		...titles.slice(1).map((heading) => [heading.start + 1, `문서 제목 '${heading.name}': 파일에 하나만 둠`]),
		...sections.flatMap((heading, index) => {
			const first = sections.findIndex((other) => lower(other.name) === lower(heading.name));
			return [
				...(heading.level > middleLevel ? [[heading.start + 1, `제목 '${heading.name}': ###까지만 씀. 표의 이름은 **이름**으로 씀`]] : []),
				...(heading.level === middleLevel && (firstMajor < 0 || index < firstMajor)
					? [[heading.start + 1, `중분류 '${heading.name}': 앞에 대분류가 없음`]]
					: []),
				...(numberPattern.test(heading.name) ? [[heading.start + 1, `제목 '${heading.name}': 번호를 뺌`]] : []),
				...(first < index ? [[heading.start + 1, `절 이름 '${heading.name}': ${sections[first].start + 1}줄에 이미 있음`]] : []),
			];
		}),
	];
};

// ----------------------------------------------------------------------------------------
// 목차와 표
//
// 목차는 이름 줄 `**목차**` 아래의 링크 목록입니다.
// 대분류는 첫 칸, 중분류는 두 칸 들여 씁니다.
// 이름과 단계가 같은 제목이 있는지 먼저 보고, 모두 있으면 순서를 봅니다.
// 표의 빈 칸은 항목의 첫 행에서만 문제입니다. 첫 칸이 빈 행은 윗행에 이어지는 행입니다.
// ----------------------------------------------------------------------------------------
const tocOf = (doc) => {
	const start = doc.lines.findIndex((line) => line.trimEnd() === "**목차**");
	if (start < 0) return [];
	const from = start + 1;
	const next = doc.lines.slice(from).findIndex((line) => !/^\s*(?:-\s|$)/.test(line));
	return doc.lines.slice(from, next < 0 ? undefined : from + next).flatMap((line, index) => {
		if (line.trim() === "") return [];
		const [, indent = "", name = line.trim(), anchor = ""] = line.match(tocPattern) ?? [];
		return [{n: from + index + 1, level: indent === "" ? 2 : middleLevel, name, anchor}];
	});
};

const tocFaults = (doc) => {
	const toc = tocOf(doc);
	if (toc.length === 0) return [];
	const isPair = (row, heading) => row.level === heading.level && row.anchor === heading.anchor && lower(row.name) === lower(heading.name);
	const sections = doc.headings.filter((heading) => heading.level === 2 || heading.level === middleLevel);
	const lost = [
		...toc
			.filter((row) => !sections.some((heading) => isPair(row, heading)))
			.map((row) => [row.n, `목차 '${row.name}': 이름과 단계가 같은 제목이 없음`]),
		...sections
			.filter((heading) => !toc.some((row) => isPair(row, heading)))
			.map((heading) => [heading.start + 1, `제목 '${heading.name}': 목차에 없음`]),
	];
	const moved = toc.find((row, index) => !(sections[index] && isPair(row, sections[index])));
	return lost.length === 0 && moved ? [[moved.n, `목차 '${moved.name}': 본문의 제목과 순서가 다름`]] : lost;
};

const tableFaults = (doc) =>
	doc.tables.flatMap((table) => {
		const end = table.start + table.lines.length;
		const [first] = table.body;
		return [
			...(table.label ? [] : [[table.start + 1, "표 앞에 이름 줄 **이름**이 없음"]]),
			...(table.start > 0 && doc.lines[table.start - 1].trim() !== "" ? [[table.start + 1, "표 앞에 빈 줄이 없음"]] : []),
			...((doc.lines[end] ?? "").trim() === "" ? [] : [[end + 1, "표 뒤에 빈 줄이 없음"]]),
			...(table.isRuled ? [] : [[table.start + 1, "표 머리 아래에 | --- | 줄이 없음"]]),
			...(table.uneven
				? [[table.uneven.n, `표의 칸 수가 표 머리와 다름 (표 머리 ${table.head.length}칸, 이 행 ${table.uneven.cells.length}칸)`]]
				: []),
			...(first?.cells[0] === "" ? [[first.n, "첫 행의 첫 칸이 비어 이어질 항목이 없음"]] : []),
			...table.body.flatMap((row) => {
				if (row.cells.every((cell) => cell === "")) return [[row.n, "모든 칸이 빈 행"]];
				return row.cells[0] !== "" && row.cells.includes("") ? [[row.n, "빈 칸. 값이 없으면 `-`를 적음"]] : [];
			}),
		];
	});

// ----------------------------------------------------------------------------------------
// 링크
//
// 절 링크는 앵커가 가리키는 제목이 있고 글자가 그 이름과 같아야 합니다.
// 다른 파일의 절은 글자에 파일 이름도 적습니다.
// `[project.md Roles](project.md#roles)` 꼴입니다.
// 폴더 밖의 파일은 있는지만 봅니다. `https:`처럼 다른 곳의 주소는 보지 않습니다.
// 목차의 줄은 목차 검사가, 카드가 없는 `Fallback` 링크는 질의 카드 검사가 알립니다.
// ----------------------------------------------------------------------------------------
const linkFault = ({dir, world}, doc, link) => {
	const raw = `[${link.text}](${link.target})`;
	const path = link.path === "" ? doc.file : normalize(link.path);
	const target = world.get(path);
	if (link.isImage && link.text.trim() === "") return `${raw}: 그림의 대체 글이 없음`;
	if (link.target === "") return `${raw}: 주소가 비어 있음`;
	if (!(target || existsSync(join(dir, path)))) return `${raw}: 가리키는 파일이 없음`;
	if (!target || link.anchor === "") return "";
	const heading = target.anchors.get(link.anchor);
	if (!heading) return `${raw}: ${path}에 그 앵커의 제목이 없음`;
	const name = target === doc ? heading.name : `${path} ${heading.name}`;
	return plain(link.text) === plain(name) ? "" : `${raw}: 링크 글자가 절 이름과 다름 (${name})`;
};

const linkFaults = (context, doc) => {
	const toc = new Set(tocOf(doc).map((row) => row.n));
	return linksOf(doc)
		.filter((link) => !(toc.has(link.n) || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link.path)))
		.filter((link) => !(link.isFallback && context.cards.every((card) => anchorOf(card.id) !== link.anchor)))
		.flatMap((link) => {
			const fault = linkFault(context, doc, link);
			return fault === "" ? [] : [[link.n, fault]];
		});
};

// ----------------------------------------------------------------------------------------
// 질의, 시나리오, 단계
//
// 질의 카드와 시나리오 ID는 폴더 전체에서 찾습니다.
// 프로젝트 질의의 표시는 화면 파일에 있습니다.
// 같은 파일 안에서 겹친 질의 id는 절 이름 검사가 알립니다.
// ----------------------------------------------------------------------------------------
const cardFaults = ({cards, marked}, doc) => [
	...cards
		.filter((card) => card.doc === doc)
		.flatMap((card) => {
			const first = cards.find((item) => item.id === card.id);
			return first.doc === doc ? [] : [[card.n, `질의 id '${card.id}': ${first.doc.file}:${first.n}에 이미 있음`]];
		}),
	...marksOf(doc).flatMap((mark) => {
		const card = cards.find((item) => anchorOf(item.id) === mark.id);
		if (!card) return [[mark.n, `Fallback [${mark.id}]: 그 id의 질의 카드가 없음`]];
		return card.isOpen ? [] : [[mark.n, `Fallback [${mark.id}]: 닫힌 질의 (${card.status}). 표시를 떼고 값을 답대로 고침`]];
	}),
	...cards
		.filter((card) => card.doc === doc && card.isOpen && card.hasFallback && !marked.has(anchorOf(card.id)))
		.map((card) => [
			card.n,
			`미결 질의 [${card.id}]: Fallback 행이 있는데 본문에 Fallback [${card.id}](#${anchorOf(card.id)}) 표시가 없음`,
		]),
];

const scenarioFaults = ({defs, scenarios}, doc) => {
	const prefixes = new Set([...scenarios.keys()].map((id) => id.slice(0, id.indexOf("-"))));
	return [
		...defs
			.filter((def) => def.doc === doc && scenarios.get(def.id) !== def)
			.map((def) => [def.n, `시나리오 ${def.id}: ${scenarios.get(def.id).doc.file}:${scenarios.get(def.id).n}에 이미 있음`]),
		...doc.masked.flatMap((line, index) =>
			[...line.matchAll(scenarioIn)]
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
// 파일에 적지 않는 값만 찍습니다.
// 미결 질의와 상태, 남은 Fallback 표시, 구현 단계의 상태입니다.
// ----------------------------------------------------------------------------------------
const briefOf = (cards, doc) => {
	const open = cards.filter((card) => card.doc === doc && card.isOpen);
	const marks = marksOf(doc);
	const stages = stagesOf(doc);
	return [
		`${doc.file}  ${doc.headings.find((heading) => heading.level === 1)?.name ?? ""}`,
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
const unknown = args.find((arg) => arg.startsWith("--"));
if (unknown) {
	console.error(`알 수 없는 옵션 ${unknown}. ${usage}`);
	process.exit(failCode);
}
if (dir && existsSync(dir) && !statSync(dir).isDirectory()) {
	console.error(`폴더가 아님: ${dir}. 설계서 파일(*.md)이 있는 폴더를 건넵니다.`);
	process.exit(failCode);
}
const files =
	dir && existsSync(dir)
		? readdirSync(dir)
				.filter((file) => file.endsWith(".md"))
				.sort()
		: [];
if (files.length === 0) {
	console.error(`${usage}\n폴더에 설계서 파일(*.md)이 있어야 합니다.`);
	process.exit(failCode);
}

const world = new Map(files.map((file) => [file, readDoc(dir, file)]));
const docs = [...world.values()];
const cards = docs.flatMap(cardsOf);
const marked = new Set(docs.flatMap((doc) => marksOf(doc).map((mark) => mark.id)));
const defs = docs.flatMap((doc) =>
	doc.sound
		.filter((table) => table.head[0] === "ID")
		.flatMap((table) => table.body.filter((row) => scenarioWhole.test(row.cells[0])).map((row) => ({doc, n: row.n, id: row.cells[0]}))),
);
const scenarios = new Map(defs.map((def) => [def.id, def]).reverse());
const faults = docs.flatMap((doc) =>
	[
		...lineFaults(doc),
		...fenceFaults(doc),
		...headingFaults(doc),
		...tocFaults(doc),
		...tableFaults(doc),
		...linkFaults({dir, world, cards}, doc),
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
