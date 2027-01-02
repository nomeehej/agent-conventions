import {existsSync, readdirSync, readFileSync, statSync} from "node:fs";
import {join, normalize} from "node:path";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서를 확인하는 기준
//
// openWords      질의의 상태가 이 말로 시작하는 경우 미결 질의이며, 그렇지 않은 경우 닫힌 질의입니다.
// namePattern    표와 코드 블록의 바로 앞에 이름을 적은 줄입니다.
// strikePattern  앞뒤에 물결표가 하나씩 붙은 글입니다. GitHub에서 취소선으로 표시됩니다.
//
// @constraint  설계서만 있는 폴더에서도 실행할 수 있도록, 패키지 없이 Node의 모듈만 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const failCode = 1;
const middleLevel = 3;
const openWords = ["Needs answer", "Waiting on BE", "Waiting on plan", "User decides"];
const usage = "쓰는 법: node check.ts <폴더>";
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

interface Fence {
	start: number;
	end?: number;
	mark: string;
	info: string | undefined;
}

interface Heading {
	start: number;
	level: number;
	name: string;
	anchor: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 한 줄
//
// n  줄 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Row {
	n: number;
	cells: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서의 표 하나
//
// uneven  칸의 수가 표 머리와 다른 첫 행입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Table {
	start: number;
	lines: string[];
	isRuled: boolean;
	uneven: Row | undefined;
	heading: Heading | undefined;
	head: string[];
	body: Row[];
	label: string;
}

interface Doc {
	file: string;
	lines: string[];
	crlf: number;
	fences: Fence[];
	masked: string[];
	headings: Heading[];
	tables: Table[];
	sound: Table[];
	anchors: Map<string, Heading>;
}

interface Card {
	doc: Doc;
	id: string;
	n: number;
	status: string;
	isOpen: boolean;
	hasFallback: boolean;
}

interface Link {
	n: number;
	isFallback: boolean;
	isImage: boolean;
	text: string;
	target: string;
	path: string;
	anchor: string;
}

interface Scenario {
	doc: Doc;
	n: number;
	id: string;
}

interface Context {
	dir: string;
	world: Map<string, Doc>;
	cards: Card[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문제 하나
//
// @desc  줄 번호와 문구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
type Problem = [number, string];

const cover = (text: string): string => "`".repeat(text.length);

const maskOf = (line: string): string => line.replace(/(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g, cover).replace(/\\[!-/:-@[-`{-~]/g, cover);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 칸 조회
//
// @desc  표의 한 줄을 칸으로 나누어 반환하며, 이스케이프한 `\|`는 칸을 나누지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const cellsOf = (line: string): string[] =>
	line
		.trim()
		.replace(/^\||(?<!\\)\|$/g, "")
		.split(/(?<!\\)\|/)
		.map((cell) => cell.trim());
const lower = (text: string): string => text.toLowerCase();
const plain = (text: string): string => lower(text.replaceAll("`", ""));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 앵커 변환
//
// @desc        제목을 소문자로 바꾸고 기호를 제거하며, 공백을 하이픈으로 바꾼 앵커를 반환합니다.
// @constraint  GitHub에서 제목에 추가되는 앵커와 같아야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const anchorOf = (name: string): string =>
	lower(name)
		.replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
		.replaceAll(" ", "-");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 퍼센트 인코딩의 해석
//
// @desc  인코딩을 해석한 글을 반환하며, 해석할 수 없는 경우 원문을 그대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const decoded = (text: string): string => {
	try {
		return decodeURIComponent(text);
	} catch {
		return text;
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 블록의 목록 조회
//
// @desc  코드 블록마다 처음과 끝의 위치, 언어를 반환하며, 닫히지 않은 코드 블록은 end가 undefined입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const fencesOf = (lines: string[]): Fence[] => {
	const fences: Fence[] = [];
	for (const [index, line] of lines.entries()) {
		const [, mark, info] = line.match(fencePattern) ?? [];
		const last = fences.at(-1);

		if (last && last.end === undefined) {
			if (mark?.startsWith(last.mark) && info === "") last.end = index;
		} else if (mark) {
			fences.push({start: index, mark, info});
		}
	}
	return fences;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 목록 조회
//
// @desc        제목마다 위치, 단계, 앵커를 반환합니다.
// @constraint  GitHub와 같도록, 중복된 제목의 앵커에는 `-1`, `-2`를 차례로 붙입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const headingsOf = (bare: string[]): Heading[] => {
	const seen = new Map<string, number>();
	return bare.flatMap((line, index) => {
		const [, marks, name = ""] = line.match(headingPattern) ?? [];
		if (!marks) return [];

		const anchor = anchorOf(name);

		const count = seen.get(anchor) ?? 0;
		seen.set(anchor, count + 1);
		return [{start: index, level: marks.length, name, anchor: count === 0 ? anchor : `${anchor}-${count}`}];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름 줄의 조회
//
// @desc  빈 줄을 제외하고 바로 앞의 줄이 `**이름**`인 경우 그 이름을, 그렇지 않은 경우 빈 문자열을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const labelAt = (lines: string[], start: number): string => {
	const above = lines.slice(0, start).findLast((line) => line.trim() !== "") ?? "";
	return above.trimEnd().match(namePattern)?.[1] ?? "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 목록 조회
//
// @desc  표마다 이름, 표가 속한 제목, 표 머리, 행을 반환하며, 칸의 수가 표 머리와 다른 첫 행을 uneven에 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const tablesOf = (lines: string[], bare: string[], headings: Heading[]): Table[] => {
	const runs: {start: number; lines: string[]}[] = [];
	for (const [index, line] of bare.entries()) {
		if (!line.startsWith("|")) continue;

		const last = runs.at(-1);

		if (last && last.start + last.lines.length === index) last.lines.push(line);
		else runs.push({start: index, lines: [line]});
	}
	return runs.map((run) => {
		const isRuled = delimiterPattern.test(run.lines[1] ?? "");
		const rows = run.lines.map((line, index) => ({n: run.start + index + 1, cells: cellsOf(line)}));
		const head = (rows[0] as Row).cells;
		const uneven = rows.find((row) => row.cells.length !== head.length);
		const heading = headings.findLast((item) => item.start < run.start);
		return {...run, isRuled, uneven, heading, head, body: rows.slice(isRuled ? 2 : 1), label: labelAt(lines, run.start)};
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서 하나의 해석
//
// @desc        설계서를 읽어 제목, 표, 코드 블록, 앵커를 반환합니다.
// @constraint  코드 블록 안의 제목, 표, 링크를 찾지 않도록, 코드 블록의 줄을 비운 후 해석합니다.
// @constraint  코드 스팬 안의 대괄호, 꺾쇠, 물결표를 문법으로 읽지 않도록, 같은 길이의 백틱으로 바꿉니다.
// @constraint  구분 줄이 없거나 칸이 맞지 않는 표는 값의 위치를 알 수 없으므로, 값을 읽는 sound에서 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readDoc = (dir: string, file: string): Doc => {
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

const valueOf = (table: Table, key: string): string | undefined => table.body.find((row) => row.cells[0] === key)?.cells[1];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 질의 카드의 조회
//
// @desc  질의 정보 표마다 질의의 id, 상태, Fallback 행이 있는지를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const cardsOf = (doc: Doc): Card[] =>
	doc.sound
		.filter((table): table is Table & {heading: Heading} => table.label === "질의 정보" && table.heading !== undefined)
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 링크의 목록 조회
//
// @desc  링크와 그림마다 글, 파일의 경로, 앵커를 반환하며, Fallback 표시인지도 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const linksOf = (doc: Doc): Link[] =>
	doc.masked.flatMap((line, index) =>
		[...line.matchAll(linkPattern)].map((match) => {
			const [raw, fallback, image, text = "", target = ""] = match;
			const [path = "", ...anchor] = target.replace(/^<|>$/g, "").split("#");
			const from = match.index + raw.indexOf("[") + 1;
			return {
				n: index + 1,
				isFallback: Boolean(fallback),
				isImage: Boolean(image),
				text: (doc.lines[index] as string).slice(from, from + text.length),
				target,
				path: decoded(path),
				anchor: decoded(anchor.join("#")),
			};
		}),
	);

const marksOf = (doc: Doc): {n: number; id: string}[] =>
	linksOf(doc).flatMap((link) => (link.isFallback && link.anchor ? [{n: link.n, id: link.anchor}] : []));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구현 단계의 조회
//
// @desc        단계, 선행 단계, 상태의 열이 모두 있는 표에서 구현 단계를 읽어 반환합니다.
// @constraint  첫 칸이 빈 행은 윗행에 이어지는 행이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const stagesOf = (doc: Doc) =>
	doc.sound.flatMap((table) => {
		const [stage = -1, deps = -1, state = -1] = ["단계", "선행 단계", "상태"].map((head) => table.head.indexOf(head));
		if ([stage, deps, state].includes(-1)) return [];

		return table.body
			.filter((row) => row.cells[0] !== "")
			.map((row) => ({
				n: row.n,
				id: row.cells[stage] as string,
				deps: (row.cells[deps] as string).split(",").flatMap((dep) => (dep.trim() === "-" || dep.trim() === "" ? [] : [dep.trim()])),
				state: row.cells[state] as string,
			}));
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 줄마다 확인하는 문제의 조회
//
// @desc        줄바꿈, 줄 끝의 공백, 가로줄, 대괄호, HTML 태그, 취소선의 문제를 줄 번호와 함께 반환합니다.
// @constraint  체크 상자와 각주의 대괄호는 링크가 아니므로 제외합니다.
// @constraint  취소선은 표의 칸을 넘지 않으므로, 표의 줄은 칸마다 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const lineFaults = (doc: Doc): Problem[] => [
	...(doc.crlf >= 0 ? [[doc.crlf + 1, "줄바꿈이 CRLF. LF로 바꿈"] as Problem] : []),
	...doc.lines.flatMap((line, index): Problem[] => (/[ \t]$/.test(line) ? [[index + 1, "줄 끝에 공백"]] : [])),
	...doc.masked.flatMap((line, index): Problem[] => {
		const text = line.replace(linkPattern, "");

		const names = [...text.matchAll(bracketPattern)].map((match) => match[1] as string).filter((name) => !/^(?:[ xX]|\^.*)$/.test(name));

		const parts = line.startsWith("|") ? text.split("|") : [text];
		return [
			...(rulePattern.test(line) ? [[index + 1, "가로줄이나 밑줄 제목. 지움"] as Problem] : []),
			...names.map((name): Problem => [index + 1, `[${name}]: 주소가 없는 대괄호. [이름](#앵커)로 고침`]),
			...(tagPattern.test(text) ? [[index + 1, `HTML 태그 ${text.match(tagPattern)?.[0]}. 지우거나 백틱으로 감쌈`] as Problem] : []),
			...(parts.some((part) => strikePattern.test(part))
				? [[index + 1, "물결표 둘 사이가 취소선으로 그려짐. 하나만 남김"] as Problem]
				: []),
		];
	}),
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 블록의 문제 조회
//
// @desc  닫히지 않았거나, 언어 또는 이름 줄이 없는 코드 블록의 문제를 줄 번호와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const fenceFaults = (doc: Doc): Problem[] =>
	doc.fences.flatMap((fence): Problem[] => [
		...(fence.end === undefined ? [[fence.start + 1, "코드 블록이 닫히지 않음"] as Problem] : []),
		...(fence.info === "" ? [[fence.start + 1, "코드 블록에 언어가 없음. mermaid, text, bash 가운데 하나를 적음"] as Problem] : []),
		...(labelAt(doc.lines, fence.start) === "" ? [[fence.start + 1, "코드 블록 앞에 이름 줄 **이름**이 없음"] as Problem] : []),
	]);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목의 문제 조회
//
// @desc  문서 제목의 위치와 수, 절 제목의 단계, 번호, 중복을 확인하며, 문제를 줄 번호와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const headingFaults = (doc: Doc): Problem[] => {
	const titles = doc.headings.filter((heading) => heading.level === 1);
	const sections = doc.headings.filter((heading) => heading.level > 1);
	const firstLine = doc.lines.findIndex((line) => line.trim() !== "");
	const firstMajor = sections.findIndex((heading) => heading.level === 2);
	return [
		...(titles[0]?.start === firstLine ? [] : [[firstLine + 1, "첫 줄이 문서 제목 `# 제목`이 아님"] as Problem]),
		...titles.slice(1).map((heading): Problem => [heading.start + 1, `문서 제목 '${heading.name}': 파일에 하나만 둠`]),
		...sections.flatMap((heading, index): Problem[] => {
			const first = sections.findIndex((other) => lower(other.name) === lower(heading.name));
			return [
				...(heading.level > middleLevel
					? [[heading.start + 1, `제목 '${heading.name}': ###까지만 씀. 표의 이름은 **이름**으로 씀`] as Problem]
					: []),
				...(heading.level === middleLevel && (firstMajor < 0 || index < firstMajor)
					? [[heading.start + 1, `중분류 '${heading.name}': 앞에 대분류가 없음`] as Problem]
					: []),
				...(numberPattern.test(heading.name) ? [[heading.start + 1, `제목 '${heading.name}': 번호를 뺌`] as Problem] : []),
				...(first < index
					? [[heading.start + 1, `절 이름 '${heading.name}': ${(sections[first] as Heading).start + 1}줄에 이미 있음`] as Problem]
					: []),
			];
		}),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 목차의 조회
//
// @desc  목차의 줄마다 이름, 단계, 앵커를 반환하며, 목차가 없는 경우 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const tocOf = (doc: Doc): {n: number; level: number; name: string; anchor: string}[] => {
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 목차의 문제 조회
//
// @desc        목차와 본문의 제목이 서로 다른 경우, 문제를 줄 번호와 함께 반환합니다.
// @constraint  빠진 제목이 있는 경우 순서도 함께 어긋나므로, 이름이 모두 일치하는 경우에만 순서를 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const tocFaults = (doc: Doc): Problem[] => {
	const toc = tocOf(doc);
	if (toc.length === 0) return [];

	const isPair = (row: {level: number; anchor: string; name: string}, heading: Heading) =>
		row.level === heading.level && row.anchor === heading.anchor && lower(row.name) === lower(heading.name);
	const sections = doc.headings.filter((heading) => heading.level === 2 || heading.level === middleLevel);
	const lost = [
		...toc
			.filter((row) => !sections.some((heading) => isPair(row, heading)))
			.map((row): Problem => [row.n, `목차 '${row.name}': 이름과 단계가 같은 제목이 없음`]),
		...sections
			.filter((heading) => !toc.some((row) => isPair(row, heading)))
			.map((heading): Problem => [heading.start + 1, `제목 '${heading.name}': 목차에 없음`]),
	];

	const moved = toc.find((row, index) => !(sections[index] && isPair(row, sections[index] as Heading)));
	return lost.length === 0 && moved ? [[moved.n, `목차 '${moved.name}': 본문의 제목과 순서가 다름`]] : lost;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 문제 조회
//
// @desc        표의 이름 줄, 앞뒤의 빈 줄, 칸의 수, 빈 칸을 확인하며, 문제를 줄 번호와 함께 반환합니다.
// @constraint  첫 칸이 빈 행은 윗행에 이어지는 행이므로, 나머지 칸이 비어 있어도 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const tableFaults = (doc: Doc): Problem[] =>
	doc.tables.flatMap((table): Problem[] => {
		const end = table.start + table.lines.length;
		const [first] = table.body;
		return [
			...(table.label ? [] : [[table.start + 1, "표 앞에 이름 줄 **이름**이 없음"] as Problem]),
			...(table.start > 0 && (doc.lines[table.start - 1] as string).trim() !== ""
				? [[table.start + 1, "표 앞에 빈 줄이 없음"] as Problem]
				: []),
			...((doc.lines[end] ?? "").trim() === "" ? [] : [[end + 1, "표 뒤에 빈 줄이 없음"] as Problem]),
			...(table.isRuled ? [] : [[table.start + 1, "표 머리 아래에 | --- | 줄이 없음"] as Problem]),
			...(table.uneven
				? [
						[
							table.uneven.n,
							`표의 칸 수가 표 머리와 다름 (표 머리 ${table.head.length}칸, 이 행 ${table.uneven.cells.length}칸)`,
						] as Problem,
					]
				: []),
			...(first?.cells[0] === "" ? [[first.n, "첫 행의 첫 칸이 비어 이어질 항목이 없음"] as Problem] : []),
			...table.body.flatMap((row): Problem[] => {
				if (row.cells.every((cell) => cell === "")) return [[row.n, "모든 칸이 빈 행"]];

				return row.cells[0] !== "" && row.cells.includes("") ? [[row.n, "빈 칸. 값이 없으면 `-`를 적음"]] : [];
			}),
		];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 링크 하나의 문제 조회
//
// @desc        링크의 글, 파일, 앵커를 확인하여 문제를 반환하며, 문제가 없는 경우 빈 문자열을 반환합니다.
// @constraint  설계서 폴더 밖의 파일은 파일이 있는지만 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const linkFault = ({dir, world}: Context, doc: Doc, link: Link): string => {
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 링크의 문제 조회
//
// @desc        외부 주소를 제외한 링크의 문제를 줄 번호와 함께 반환합니다.
// @constraint  목차의 줄은 tocFaults에서, 카드가 없는 Fallback 링크는 cardFaults에서 확인하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const linkFaults = (context: Context, doc: Doc): Problem[] => {
	const toc = new Set(tocOf(doc).map((row) => row.n));

	return linksOf(doc)
		.filter((link) => !(toc.has(link.n) || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link.path)))
		.filter((link) => !(link.isFallback && context.cards.every((card) => anchorOf(card.id) !== link.anchor)))
		.flatMap((link): Problem[] => {
			const fault = linkFault(context, doc, link);
			return fault === "" ? [] : [[link.n, fault]];
		});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 질의 카드의 문제 조회
//
// @desc        질의의 id와 상태, 본문의 Fallback 표시가 서로 맞지 않는 경우, 문제를 줄 번호와 함께 반환합니다.
// @constraint  같은 파일에서 중복된 id는 headingFaults에서 확인하므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const cardFaults = ({cards, marked}: {cards: Card[]; marked: Set<string>}, doc: Doc): Problem[] => [
	...cards
		.filter((card) => card.doc === doc)
		.flatMap((card): Problem[] => {
			const first = cards.find((item) => item.id === card.id) as Card;

			return first.doc === doc ? [] : [[card.n, `질의 id '${card.id}': ${first.doc.file}:${first.n}에 이미 있음`]];
		}),
	...marksOf(doc).flatMap((mark): Problem[] => {
		const card = cards.find((item) => anchorOf(item.id) === mark.id);
		if (!card) return [[mark.n, `Fallback [${mark.id}]: 그 id의 질의 카드가 없음`]];

		return card.isOpen ? [] : [[mark.n, `Fallback [${mark.id}]: 닫힌 질의 (${card.status}). 표시를 떼고 값을 답대로 고침`]];
	}),
	...cards
		.filter((card) => card.doc === doc && card.isOpen && card.hasFallback && !marked.has(anchorOf(card.id)))
		.map(
			(card): Problem => [
				card.n,
				`미결 질의 [${card.id}]: Fallback 행이 있는데 본문에 Fallback [${card.id}](#${anchorOf(card.id)}) 표시가 없음`,
			],
		),
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시나리오의 문제 조회
//
// @desc  ID가 중복된 시나리오와 Scenarios 표에 없는 ID를 줄 번호와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const scenarioFaults = ({defs, scenarios}: {defs: Scenario[]; scenarios: Map<string, Scenario>}, doc: Doc): Problem[] => {
	const prefixes = new Set([...scenarios.keys()].map((id) => id.slice(0, id.indexOf("-"))));
	return [
		...defs
			.filter((def) => def.doc === doc && scenarios.get(def.id) !== def)
			.map((def): Problem => [def.n, `시나리오 ${def.id}: ${scenarios.get(def.id)?.doc.file}:${scenarios.get(def.id)?.n}에 이미 있음`]),
		...doc.masked.flatMap((line, index) =>
			[...line.matchAll(scenarioIn)]
				.filter((match) => prefixes.has(match[1] as string) && !scenarios.has(match[0]))
				.map((match): Problem => [index + 1, `시나리오 ${match[0]}: Scenarios 표에 없음`]),
		),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구현 단계의 문제 조회
//
// @desc  상태가 Ready인 단계의 선행 단계가 Done이 아닌 경우, 문제를 줄 번호와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const stageFaults = (doc: Doc): Problem[] => {
	const stages = stagesOf(doc);
	return stages
		.filter((stage) => stage.state === "Ready")
		.flatMap((stage) =>
			stage.deps
				.map((dep) => [dep, stages.find((other) => other.id === dep)?.state ?? "없는 단계"] as const)
				.filter(([, state]) => state !== "Done")
				.map(([dep, state]): Problem => [stage.n, `단계 ${stage.id} (Ready): 선행 단계 ${dep}의 상태가 Done이 아님 (${state})`]),
		);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서의 요약
//
// @desc  미결 질의, Fallback 표시, 구현 단계의 수와 목록을 출력할 줄로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const briefOf = (cards: Card[], doc: Doc): string[] => {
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

const world = new Map(files.map((file) => [file, readDoc(dir as string, file)]));
const docs = [...world.values()];
const cards = docs.flatMap(cardsOf);
const marked = new Set(docs.flatMap((doc) => marksOf(doc).map((mark) => mark.id)));
const defs = docs.flatMap((doc) =>
	doc.sound
		.filter((table) => table.head[0] === "ID")
		.flatMap((table) =>
			table.body.filter((row) => scenarioWhole.test(row.cells[0] as string)).map((row) => ({doc, n: row.n, id: row.cells[0] as string})),
		),
);
const scenarios = new Map(defs.map((def): [string, Scenario] => [def.id, def]).reverse());
const faults = docs.flatMap((doc) =>
	[
		...lineFaults(doc),
		...fenceFaults(doc),
		...headingFaults(doc),
		...tocFaults(doc),
		...tableFaults(doc),
		...linkFaults({dir: dir as string, world, cards}, doc),
		...cardFaults({cards, marked}, doc),
		...scenarioFaults({defs, scenarios}, doc),
		...stageFaults(doc),
	]
		.sort((a, b) => a[0] - b[0])
		.map(([n, text]) => `${doc.file}:${n}  ${text}`),
);
for (const doc of docs) console.log(`${briefOf(cards, doc).join("\n")}\n`);
console.log(`문제 ${faults.length}${faults.length > 0 ? `\n${faults.map((fault) => `  ${fault}`).join("\n")}` : ""}`);
console.log(`파일 ${files.length}개를 검사했습니다`);
if (faults.length > 0) process.exit(failCode);
