import {readFileSync, writeFileSync} from "node:fs";
import {relative} from "node:path";
import type {Comment} from "oxc-parser";

import {all_option, runAll} from "../check-kit/all.ts";
import {isEntry} from "../check-kit/entry.ts";
import {listFiles} from "../check-kit/files.ts";
import {findParser, missing_parser} from "../check-kit/parser.ts";
import type {ParseSync} from "../check-kit/parser.ts";
import {findBiomeConfig} from "../check-kit/project.ts";
import {fail_code, formatViolation, printSummary} from "../check-kit/report.ts";
import type {Violation} from "../check-kit/report.ts";
import {isGenerated, loadRules, runRules} from "../check-kit/rules.ts";
import {isNode, visitNodes} from "../check-kit/tree.ts";
import type {SyntaxNode} from "../check-kit/tree.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주석 검사의 상수
//
// service_line_min      본문에 상자를 둘 수 있는 service의 줄 수입니다. 본문의 주석은 세지 않습니다.
// service_sections      service의 본문을 나누는 구획의 이름과 차례입니다.
// default_indent_width  `biome.json`에 `indentWidth`가 없는 경우, 탭 하나를 계산하는 열의 수입니다.
// wide_character        한글처럼 두 열을 차지하는 글자입니다.
// box_edge              상자의 위아래 선입니다. `//`나 `/*`를 제외한 글입니다.
// box_row               이름과 설명입니다. 두 칸 이상의 공백으로 구분됩니다.
// tag_line              태그로 시작하는 줄입니다. `@scope/name` 같은 패키지의 이름은 이름 줄로 처리합니다.
// name_brackets         `Map<string, number>`처럼 이름에 포함된 괄호입니다. 그 안의 쉼표는 두 이름으로 계산하지 않습니다.
// code_name             코드에서 찾는 이름입니다. `Variant=Fill`이나 한글 이름은 찾지 않습니다.
// tool_comment          도구가 정한 자리에 두는 지시입니다. 앞의 `//`, `/*`, `/**`를 제외한 글입니다.
// legal_notice          파일의 첫 주석에 두는 라이선스 고지입니다.
// component_name        본문에 상자를 둘 수 있는 컴포넌트와 훅의 이름입니다.
// schema_name           zod의 스키마를 담은 이름입니다.
// schema_root           스키마를 만드는 식이 시작하는 이름입니다.
// component_wrapper     인자가 함수의 이름이어도 컴포넌트를 반환하는 React의 함수입니다.
// transaction_method    트랜잭션을 여는 메서드의 이름입니다. Prisma의 `$transaction`을 포함합니다.
// test_call             `test.use(…)` 같은 설정을 제외한, 테스트와 그 묶음의 호출입니다.
// css_comment           문자열과 `url(…)`도 함께 찾아, 그 안의 `/*`를 주석에서 제외합니다.
// malformed_notation    `[unit:초]`, `[unit: ]`, `[sec]`처럼 키, 콜론, 공백, 값의 형식이 아닌 표기입니다.
// record_id             노드, 결정, 티켓의 ID입니다. `SHA-256` 같은 표준의 이름과 `GPT-4` 같은 두 자리까지의 수는 제외합니다.
// quoted_text           값이나 문구를 그대로 옮긴 글입니다. 그 안의 마침표와 ID는 문장의 것으로 처리하지 않습니다.
// second_sentence       문장이 끝난 뒤에 이어지는 다른 문장입니다. 줄 끝의 부연 표기는 제외합니다.
// box_hint              고치는 방법에 상자의 모양이 필요한 위반입니다. 이 위반이 있으면 box_example을 한 번 출력합니다.
// box_example           제목, 이름 줄, 태그 줄이 하나씩 있는 올바른 상자입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const box_width = 140;
const inner_box_limit = 5;
const service_line_min = 30;
const service_sections = ["조회", "저장", "후속", "결과"];
const default_indent_width = 2;
const indent_width_setting = /"indentWidth":\s*(\d+)/;
const wide_character = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;
const box_edge = /^-{20,}$/;
const box_row = /^(\S.*?) {2,}(\S.*)$/;
const box_tag = /^(@[A-Za-z]+)\s+(\S.*)$/;
const tag_line = /^@[^\s/]*(?=\s|$)/;
const name_brackets = /<.*>|\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g;
const code_name = /^[A-Za-z_$][\w$.-]*$/;
const sentence_end = /(?:[.!?]|니다|[한된는린]다|[있없]다)$/;
const tool_comment =
	/^\/\s*<(?:reference|amd-)|^\*?\s*(?:@ts-|@vite-|@vitest-|@jsx|@refresh|[@#]__PURE__|biome-|eslint-|oxlint-|prettier-|stylelint-|webpack[A-Z]\w*:|c8 |v8 |istanbul |#(?:end)?region)/;
const legal_notice = /^!|@license|@preserve|\bcopyright\b|SPDX-License-Identifier/i;
const component_name = /^(?:[A-Z]|use[A-Z])/;
const schema_name = /Schema$/;
const schema_root = /^z$|Schema$/;
const derived_method =
	/^(?:extend|merge|pick|omit|partial|required|array|optional|nullable|strict|passthrough|catchall|describe|default|refine|superRefine|transform|or|and|brand|readonly|meta|openapi|safeExtend|loose|strip|pipe|catch|prefault|check|overwrite)$/;
const component_wrapper = /^(?:React\.)?(?:memo|forwardRef)$/;
const transaction_method = /^\$?transaction$/;
const hook_name = /^use[A-Z]/;
const test_call = /^(?:test|it|describe)(?:\.(?:describe|each|only|skip|serial|parallel|concurrent|sequential))*[(`]/;
const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts|css)$/;
const type_declaration = /^TS(?:Interface|TypeAlias|Enum)Declaration$/;
const cast_expression = /^TS(?:As|Satisfies)Expression$/;
const function_expression = /^(?:ArrowFunction|Function)Expression$/;
const callable_declaration = /^(?:TSDeclareFunction|FunctionDeclaration|ClassDeclaration)$/;
const css_comment = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\((?!\s*["'])[^)]*\)|\/\*[\s\S]*?\*\//g;
const css_charset = /^\s*@charset "[^"]*";/;
const tag_names = ["@desc", "@example", "@constraint", "@caution", "@exception", "@temporary", "@ref"];
const single_tags = ["@desc", "@ref"];
const notation = /\[([^[\]:{}"'\s]+): ((?:[^[\]]|\[[^[\]]*\])+)\]/g;
const row_end_notations = /(?: ?\[[^[\]:{}"'\s]+: (?:[^[\]]|\[[^[\]]*\])+\])+$/;
const known_notation = /\[(?:unit|default|range|format): (?:[^[\]]|\[[^[\]]*\])+\]/;
const code_text = /`[^`]*`/g;
const malformed_notation = /\[(?:(?:unit|default|range|format):(?:\S[^\]]*|\s*)|[가-힣]+:\S[^\]]*|ms|sec|min|hour|day|px|byte)\]/;
const notation_keys = ["unit", "default", "range", "format"];
const record_id =
	/\b(?:DEC-\d+|D\d{3,}|(?!(?:AES|BASE|CP|CRC|CVE|ECMA|ES|EUC|GMT|HMAC|HTTP|IEC|IEEE|ISA|ISO|KS|RFC|RSA|SHA|TLS|TS|UTC|UTF|WCAG|WIN)-)[A-Z]{2,}-\d{3,})\b/;
const quoted_text = /`[^`]*`|"[^"]*"|“[^”]*”/g;
const second_sentence = /(?:[가-힣]|[a-z]{2})\)?[.!?] +[A-Z가-힣]/;
const unit_names = ["ms", "sec", "min", "hour", "day", "px", "byte", "micro USD"];
const korean_letter = /[가-힣]/;
const wrong_place = "상자는 선언의 바로 위, 컴포넌트와 훅의 본문, 트랜잭션이 있고 본문이 30줄 이상인 service의 본문에만 둡니다";
const usage = "쓰는 법: node check.ts [--fix] <파일이나 폴더>";
const box_hint = /^(?:한 행에는|상자의 폭|주석은 상자에만|CSS의 주석은)/;
const box_example_edge = `// ${"-".repeat(box_width - "// ".length)}`;
const box_example = [
	"올바른 상자의 예입니다. CSS는 줄마다 /* */로 적습니다.",
	box_example_edge,
	"// 가격 범위 필터",
	"//",
	"// min  조회할 상품의 최소 가격입니다.",
	"//",
	"// @caution  최소 가격은 최대 가격을 넘지 않아야 합니다.",
	box_example_edge,
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 탭의 너비 조회
//
// @desc  파일에 가장 가까운 `biome.json`의 `indentWidth`를 읽어 탭 하나를 계산하는 열의 수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readIndentWidth = (path: string): number => {
	const width = findBiomeConfig(path)
		.files.map((file) => indent_width_setting.exec(file.text)?.[1])
		.findLast((setting) => setting !== undefined);

	return width === undefined ? default_indent_width : Number(width);
};

const measureWidth = (text: string): number => text.length + (text.match(wide_character)?.length ?? 0);

const padText = (text: string, width: number): string => `${text}${" ".repeat(Math.max(0, width - measureWidth(text)))}`;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자 안의 줄
//
// name  이름이나 태그입니다. 이름과 설명으로 나뉘지 않는 줄에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Entry {
	line: string;
	name: string | undefined;
	text: string | undefined;
}

interface Box {
	title: string;
	rows: Entry[];
	tags: Entry[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자의 해석
//
// @desc  위아래 선을 제외한 줄을 제목, 이름 줄, 태그 줄로 나누며, 이름과 설명으로 나뉘지 않는 줄은 text 없이 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseBox = (lines: string[]): Box => {
	const [title = "", ...rest] = lines.slice(1, -1);
	const entries = rest.filter((line) => line !== "");
	const tags = entries.filter((line) => tag_line.test(line));
	const rows = entries.filter((line) => !tag_line.test(line));

	const readEntry = (line: string, pattern: RegExp): Entry => {
		const match = pattern.exec(line);

		return {line, name: match?.[1], text: match?.[2]};
	};

	return {title, rows: rows.map((line) => readEntry(line, box_row)), tags: tags.map((line) => readEntry(line, box_tag))};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 태그의 정렬 순서
//
// @desc  태그의 정렬 순위를 반환하며, `@desc`는 0, `@ref`는 2, 나머지 태그는 1입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const rankTag = ({name}: Entry): number => {
	if (name === "@desc") return 0;

	return name === "@ref" ? 2 : 1;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자의 출력
//
// @desc  제목, 이름 줄, 태그 줄을 빈 줄로 구분하고, 묶음마다 설명의 열을 가장 긴 이름에 맞춘 줄을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const printBox = (box: Box, dashCount: number): string[] => {
	const printEntries = (entries: Entry[]) => {
		const width = Math.max(0, ...entries.map((entry) => measureWidth(entry.name as string))) + 2;

		return entries.length === 0 ? [] : ["", ...entries.map((entry) => `${padText(entry.name as string, width)}${entry.text}`)];
	};

	const edge = "-".repeat(dashCount);
	const tags = box.tags.toSorted((left, right) => rankTag(left) - rankTag(right));

	return [edge, box.title, ...printEntries(box.rows), ...printEntries(tags), edge];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부연 표기의 결함 조회
//
// @desc  설명에 적힌 대괄호 표기의 자리, 키, 단위를 확인하며, 결함의 문구나 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findNotationFault = (text: string): string | undefined => {
	if (malformed_notation.test(text.replace(code_text, ""))) return "부연 표기는 키, 콜론, 공백, 값의 차례로 적습니다";

	const [atEnd = ""] = row_end_notations.exec(text) ?? [];
	if (known_notation.test(text.slice(0, text.length - atEnd.length))) return "부연 표기는 줄의 끝에 적습니다";

	const notations = [...atEnd.matchAll(notation)];
	const unknown = notations.find(([, key = ""]) => !notation_keys.includes(key));
	if (unknown !== undefined) return `부연 표기의 키는 ${notation_keys.join(", ")}입니다(${unknown[1]})`;

	const wrongUnit = notations.find(([, key, value = ""]) => key === "unit" && !unit_names.includes(value));
	if (wrongUnit !== undefined) return `단위는 ${unit_names.join(", ")}입니다(${wrongUnit[2]})`;

	return undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자의 글에 있는 결함 조회
//
// @desc  제목, 이름 줄, 태그 줄을 확인하며, 자동으로 고칠 수 없는 결함의 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findTextFaults = (box: Box, lines: string[]): string[] => {
	const {title, rows, tags} = box;
	const faults: string[] = [];
	const isSplitRow = ({line, name}: Entry) => name === undefined || line.startsWith(" ") || /[,·]/.test(name.replace(name_brackets, ""));
	const unknown = tags.find((tag) => !tag_names.includes(tag.name ?? (tag.line.split(" ", 1)[0] as string)));
	const repeated = single_tags.find((name) => tags.filter((tag) => tag.name === name).length > 1);
	const statements = tags.filter(({name, text}) => text !== undefined && name !== "@example" && name !== "@ref");
	const texts = [...rows.filter(({text}) => text !== undefined), ...statements].map(({text}) => text as string);
	const notationFaults = texts.flatMap((text) => findNotationFault(text) ?? []);
	const [recordId] = [title, ...texts].flatMap(
		(text) => record_id.exec(text.replace(quoted_text, "").replace(row_end_notations, "")) ?? [],
	);

	if (title === "" || title.startsWith("@") || sentence_end.test(title)) faults.push("상자의 첫 줄은 명사로 끝나는 제목입니다");
	if (rows.length + tags.length === 0) faults.push("제목만 있는 상자는 두지 않습니다. 이름 줄이나 태그 줄을 적습니다");
	if (rows.some(isSplitRow)) {
		faults.push("한 행에는 이름 하나와 설명 한 줄을 적습니다. 이름마다 `min  최소 가격입니다.`처럼 쓰고 다음 줄로 잇지 않습니다");
	}
	if (unknown !== undefined) faults.push(`태그는 ${tag_names.join(", ")}입니다(${unknown.name ?? unknown.line})`);
	else if (tags.some((tag) => tag.text === undefined)) faults.push("태그의 설명을 같은 줄에 적습니다");
	if (repeated !== undefined) faults.push(`${repeated}는 상자마다 한 줄입니다`);
	if (statements.some(({text}) => second_sentence.test((text as string).replace(quoted_text, "")))) {
		faults.push("태그 한 줄에는 한 문장을 적습니다");
	}
	if (recordId !== undefined) faults.push(`기록의 ID는 @ref에만 적습니다(${recordId})`);
	if (lines.some((line) => line.includes("\t"))) faults.push("상자의 글에는 탭을 쓰지 않습니다");

	return [...faults, ...notationFaults];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자의 이름과 코드 대조
//
// @desc  상자의 이름을 아래 코드에서 차례로 찾으며, 없거나 다른 차례에 있는 이름의 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findNameFaults = (rows: Entry[], code: string): string[] => {
	const faults: string[] = [];
	let from = 0;

	for (const {name = ""} of rows.filter((row) => code_name.test(row.name ?? ""))) {
		const pattern = new RegExp(`(?<![\\w$-])${name.replace(/[.$]/g, "\\$&")}(?![\\w$-])`, "g");
		const isKnown = pattern.test(code);

		pattern.lastIndex = from;
		const found = pattern.exec(code);

		if (!isKnown) faults.push(`상자의 이름이 아래 코드에 없습니다(${name})`);
		else if (found === null) faults.push(`상자의 이름이 코드와 다른 차례에 있습니다(${name})`);

		from = found?.index ?? from;
	}

	return faults;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주석 하나
//
// isLine  한 줄로 닫힌 주석인지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SourceComment {
	text: string;
	isLine: boolean;
	start: number;
	end: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 빈 줄 없이 이어진 주석의 묶음
//
// isBox     위아래 선이 있는 상자의 시작인지 나타냅니다.
// isClosed  아래 선까지 읽었는지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Run {
	isBox: boolean;
	isClosed: boolean;
	start: number;
	end: number;
	lines: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이어진 주석의 묶음
//
// @desc  도구의 지시를 제외하고 빈 줄 없이 이어진 주석을 묶으며, 위아래 선이 있는 묶음을 상자로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const groupComments = (comments: SourceComment[], source: string): Run[] => {
	const runs: Run[] = [];

	for (const {text, isLine, start, end} of comments) {
		const isAlone = source.slice(source.lastIndexOf("\n", start - 1) + 1, start).trim() === "";
		const line = text.replace(/^ /, "").trimEnd();
		const last = runs.at(-1);
		const isEdge = isLine && isAlone && box_edge.test(line);
		const isNext = last !== undefined && isLine && isAlone && /^\r?\n[^\S\n]*$/.test(source.slice(last.end, start));

		const isInBox = isNext && last.isBox && !last.isClosed;
		if (tool_comment.test(text) && !isInBox) continue;

		if (isNext && (last.isBox ? !last.isClosed : !isEdge)) {
			last.end = end;
			last.isClosed = isEdge;
			last.lines.push(line);
		} else {
			runs.push({isBox: isEdge, isClosed: false, start, end, lines: [line]});
		}
	}

	return runs;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 타입 단언을 제외한 값의 조회
//
// @desc  `memo(Row) as typeof Row`처럼 `as`나 `satisfies`가 붙은 값에서 그 안의 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const stripCast = (value: SyntaxNode | null | undefined): SyntaxNode | null | undefined =>
	cast_expression.test(value?.type ?? "") ? stripCast(value?.expression as SyntaxNode) : value;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 함수인 값의 조회
//
// @desc     값이 함수이거나 `memo(() => …)`처럼 함수를 감싸는 호출인 경우, 그 함수를 반환합니다.
// @caution  `rows.map(…)`과 `useMemo(…)`의 결과는 함수가 아니므로, 메서드와 훅의 호출은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFunction = (value: SyntaxNode | null | undefined): SyntaxNode | undefined => {
	if (!isNode(value)) return undefined;
	if (function_expression.test(value.type)) return value;

	const {type, callee} = value;
	const isWrapper =
		type === "CallExpression" &&
		(callee?.type === "Identifier" ? !hook_name.test(callee.name as string) : callee?.object?.name === "React");

	return isWrapper ? readFunction(value.arguments?.[0]) : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트를 감싸는 호출의 판정
//
// @desc  값이 `memo`나 `forwardRef`의 호출인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isComponentCall = (value: SyntaxNode | null | undefined): boolean => {
	if (value?.type !== "CallExpression") return false;

	const {name, object, property} = value.callee as SyntaxNode;

	return component_wrapper.test(name ?? `${object?.name}.${property?.name}`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 감싼 컴포넌트의 이름 조회
//
// @desc  `memo(forwardRef(Row))`처럼 겹친 호출에서도 가장 안쪽의 이름을 반환하며, 이름이 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readWrappedName = (value: SyntaxNode | null | undefined): string | undefined =>
	isComponentCall(value) ? readWrappedName(value?.arguments?.[0]) : value?.name;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출이 이어진 식의 첫 이름
//
// @desc  `z.object({…}).strict()`의 `z`처럼 호출과 속성이 이어진 식이 시작하는 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readChainRoot = (value: SyntaxNode | null | undefined): string | undefined => {
	if (value?.type === "Identifier") return value.name;
	if (value?.type === "CallExpression") {
		const callee = value.callee as SyntaxNode;

		return callee.type === "Identifier" ? undefined : readChainRoot(callee);
	}

	return value?.type === "MemberExpression" ? readChainRoot(value.object as SyntaxNode) : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스키마의 판정
//
// @desc  이름이 `Schema`로 끝나고 `z`나 다른 스키마에서 이어 만든 값인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isSchema = (name: string, value: SyntaxNode | null | undefined): boolean => {
	if (!schema_name.test(name) || value?.type !== "CallExpression") return false;

	const root = readChainRoot(value) ?? "";
	const method = ((value.callee as SyntaxNode).property as SyntaxNode | undefined)?.name ?? "";

	return root === "z" || (schema_root.test(root) && derived_method.test(method));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언
//
// kind      callable은 함수와 컴포넌트와 훅, type은 타입, const는 그 밖의 변수입니다.
// isSchema  `productSchema`처럼 zod의 스키마를 담은 변수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Declaration {
	name: string;
	kind: "callable" | "type" | "const" | "other";
	isExported: boolean;
	isSchema?: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선언의 이름과 종류 조회
//
// @desc        문장에서 내보내기를 제외한 선언을 읽어 이름, 종류(callable, type, const, other), 내보낸 선언인지를 반환합니다.
// @constraint  `create(…)`처럼 호출의 결과를 저장한 훅도 callable입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readDeclaration = (statement: SyntaxNode): Declaration => {
	const isExported = /^Export(?:Named|Default)Declaration$/.test(statement.type);
	const declaration = statement.declaration ?? statement;
	const [variable] = declaration.type === "VariableDeclaration" ? (declaration.declarations ?? []) : [];
	const value = stripCast(variable === undefined ? declaration : variable.init);
	const name = variable?.id?.name ?? declaration.id?.name ?? readWrappedName(value) ?? "default";

	if (type_declaration.test(declaration.type)) return {name, kind: "type", isExported};

	const isBuiltHook = hook_name.test(name) && value?.type === "CallExpression";
	const isCallable = callable_declaration.test(declaration.type) || readFunction(value) !== undefined;
	if (isCallable || isBuiltHook || isComponentCall(value)) return {name, kind: "callable", isExported};

	return {name, kind: variable === undefined ? "other" : "const", isExported, isSchema: isSchema(name, value)};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자가 필요한 선언의 조회
//
// @desc        `export {name}`, `export default name`, `export default memo(name)`을 포함하여, 내보낸 함수, 타입, 스키마를 반환합니다.
// @constraint  오버로드는 첫 번째 시그니처만 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listExports = (program: SyntaxNode) => {
	const body = program.body as SyntaxNode[];
	const names = body.flatMap(({type, source, specifiers, declaration}) => {
		if (type === "ExportDefaultDeclaration") return readWrappedName(stripCast(declaration)) ?? [];

		return type === "ExportNamedDeclaration" && source === null ? (specifiers ?? []).map(({local}) => local?.name) : [];
	});
	const declarations = body
		.map((statement) => ({statement, ...readDeclaration(statement)}))
		.filter(({name, kind, isExported, isSchema}) => (/^(?:type|callable)$/.test(kind) || isSchema) && (isExported || names.includes(name)));

	return declarations.filter(
		({name, kind}, index) => declarations.findIndex((other) => other.name === name && other.kind === kind) === index,
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 트랜잭션의 판정
//
// @desc  노드나 그 안의 노드가 트랜잭션을 여는 호출인 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hasTransaction = (root: SyntaxNode): boolean => {
	const calls: SyntaxNode[] = [];
	visitNodes(root, (node) => {
		if (node.type === "CallExpression" && transaction_method.test(node.callee?.property?.name ?? "")) calls.push(node);
	});

	return calls.length > 0;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구획 상자를 둘 수 있는 service의 본문 조회
//
// @desc        내보낸 함수에서 트랜잭션이 있고 줄 수가 service_line_min 이상인 본문을 반환합니다.
// @constraint  상자를 넣거나 지워도 결과가 같도록, 본문의 주석은 줄 수에서 제외합니다.
// @caution     listExports는 오버로드의 첫 번째 시그니처만 반환하므로, 본문이 있는 선언을 이름으로 다시 찾습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listServiceBodies = (program: SyntaxNode, source: string): SyntaxNode[] => {
	const names = listExports(program)
		.filter(({name, kind}) => kind === "callable" && !component_name.test(name))
		.map(({name}) => name);

	return (program.body as SyntaxNode[])
		.filter((statement) => names.includes(readDeclaration(statement).name))
		.map((statement) => statement.declaration ?? statement)
		.map((item) => (item.type === "FunctionDeclaration" ? item : readFunction(stripCast(item.declarations?.[0]?.init ?? item)))?.body)
		.filter((body): body is SyntaxNode => {
			if (!isNode(body) || body.type !== "BlockStatement" || !hasTransaction(body)) return false;

			const lines = source.slice(body.start, body.end).split("\n").slice(1, -1);

			return lines.filter((line) => !line.trim().startsWith("//")).length >= service_line_min;
		});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자를 둘 수 있는 문장 목록
//
// isInner    컴포넌트, 훅, service의 본문인지 나타냅니다.
// isService  service의 본문인지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Holder {
	statements: SyntaxNode[];
	isInner: boolean;
	isService?: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자를 둘 수 있는 문장 목록의 조회
//
// @desc  파일의 최상위, 컴포넌트와 훅과 긴 service의 본문, `declare global`의 본문에 있는 문장 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listHolders = (program: SyntaxNode, source: string): Holder[] => {
	const holders: Holder[] = [
		{statements: program.body as SyntaxNode[], isInner: false},
		...listServiceBodies(program, source).map(({body}) => ({statements: body as SyntaxNode[], isInner: true, isService: true})),
	];

	const addBody = (body: SyntaxNode | undefined) => {
		if (body?.type === "BlockStatement") holders.push({statements: body.body as SyntaxNode[], isInner: true});
	};

	visitNodes(program, (node) => {
		if (node.type === "TSModuleBlock") holders.push({statements: node.body as SyntaxNode[], isInner: false});
		if (node.type === "VariableDeclarator" && component_name.test(node.id?.name ?? "")) {
			addBody(readFunction(node.init)?.body as SyntaxNode | undefined);
		}
		if (node.type === "FunctionDeclaration" && component_name.test(node.id?.name ?? "")) addBody(node.body as SyntaxNode);
	});

	return holders;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 도구의 지시를 비운 글
//
// @desc  상자와 선언 사이에 도구의 지시를 둘 수 있도록, 도구의 지시만 있는 줄을 비운 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hideToolComments = (text: string): string =>
	text
		.split("\n")
		.map((line) => (line.trim().startsWith("//") && tool_comment.test(line.trim().slice(2)) ? "-" : line))
		.join("\n")
		.replace(/^-$/gm, "");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패턴에 있는 이름의 조회
//
// @desc  `[value, setValue]`나 `{data: rows}`처럼 여러 이름을 선언하는 패턴에서 선언된 이름을 모두 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readPatternNames = (pattern: unknown): string[] => {
	if (!isNode(pattern)) return [];
	if (pattern.type === "Identifier") return [pattern.name as string];

	const {elements = [], properties = [], left, argument} = pattern;

	return [...elements, ...properties.map((property) => property.value ?? property), left, argument].flatMap(readPatternNames);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 문장에서 선언한 이름의 조회
//
// @desc  변수와 함수의 선언에서 이름을 반환하며, 선언이 아닌 문장은 빈 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDeclaredNames = ({type, id, declarations = []}: SyntaxNode): string[] =>
	[type === "FunctionDeclaration" ? id : undefined, ...declarations.map((variable) => variable.id)].flatMap(readPatternNames);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자가 설명하는 코드
//
// section  상자의 아래부터 다음 상자의 앞까지의 문장입니다.
// code     상자의 이름을 대조할 코드입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Target {
	holder: Holder;
	statement: SyntaxNode;
	declaration: Declaration;
	section: SyntaxNode[];
	constants: SyntaxNode[];
	code: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구획의 이름 검사
//
// @desc        컴포넌트 안의 상자에서 다른 구획의 선언을 적은 줄과 차례가 다른 줄을 찾아 위반 문장을 반환합니다.
// @constraint  화면의 상자는 값의 줄을 먼저, 구역의 줄을 뒤에 적으므로 두 묶음의 차례를 따로 검사합니다.
// @caution     JSX의 태그로 쓰인 이름은 다른 구획의 선언과 같아도 화면의 구역으로 봅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findSectionFaults = (rows: Entry[], {holder, section, code}: Target): string[] => {
	const declaredHere = section.flatMap(listDeclaredNames);
	const declaredElsewhere = holder.statements.flatMap(listDeclaredNames).filter((name) => !declaredHere.includes(name));
	const tags = [...code.matchAll(/<([\w$]+)/g)].map(([, name]) => name);
	const strayRows = rows.filter(({name = ""}) => declaredElsewhere.includes(name) && !tags.includes(name));
	const ownRows = rows.filter((row) => !strayRows.includes(row));
	const strayFaults = strayRows.map(({name}) => `상자의 이름이 이 구획의 선언이 아닙니다(${name})`);

	if (!section.some(({type}) => type === "ReturnStatement")) return [...strayFaults, ...findNameFaults(ownRows, code)];

	const valueRows = ownRows.filter(({name = ""}) => declaredHere.includes(name));
	const regionRows = ownRows.filter((row) => !valueRows.includes(row));
	const lateRows = valueRows.filter((row) => ownRows.indexOf(row) >= valueRows.length);

	return [
		...strayFaults,
		...lateRows.map(({name}) => `화면의 상자에는 값과 함수를 구역보다 먼저 적습니다(${name})`),
		...findNameFaults(valueRows, code),
		...findNameFaults(regionRows, code),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// service 구획의 상자 검사
//
// @desc        제목의 구획 이름과 차례, 그 구획에서 선언하지 않은 이름의 줄을 찾아 위반 문장을 반환합니다.
// @constraint  구획의 이름은 한국어로 쓴 제목에서만 검사합니다.
// @caution     트랜잭션 안에서 다시 선언한 이름도 그 구획의 선언입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findServiceFaults = (box: Box, {section, code}: Target, earlierTitles: string[]): string[] => {
	const declared: string[] = [];
	visitNodes(section, (node) => {
		if (/^(?:VariableDeclarator|FunctionDeclaration)$/.test(node.type)) declared.push(...readPatternNames(node.id));
	});

	const readRank = (title: string) => service_sections.findIndex((name) => title.endsWith(`의 ${name}`));
	const isLate = earlierTitles.some((title) => readRank(title) >= readRank(box.title));
	const strayRows = box.rows.filter(({name = ""}) => code_name.test(name) && !declared.includes(name));
	const titleFaults = [
		...(readRank(box.title) < 0 ? [`service의 구획은 ${service_sections.join(", ")}입니다. 제목을 \`의 조회\`처럼 끝냅니다`] : []),
		...(readRank(box.title) >= 0 && isLate ? [`service의 상자는 ${service_sections.join(", ")}의 차례로 하나씩 둡니다`] : []),
	];

	return [
		...(korean_letter.test(box.title) ? titleFaults : []),
		...strayRows.map(({name}) => `상자의 이름이 이 구획의 선언이 아닙니다(${name})`),
		...findNameFaults(
			box.rows.filter((row) => !strayRows.includes(row)),
			code,
		),
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자가 설명하는 코드의 조회
//
// @desc        상자 바로 아래의 문장을 찾아 그 선언, 구획의 문장, 이름을 대조할 코드를 반환하며, 없는 경우 undefined를 반환합니다.
// @constraint  상수의 상자는 이어진 상수까지, 컴포넌트 안의 상자는 다음 상자의 앞까지를 설명합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findTarget = (box: Run, {holders, boxes, source}: {holders: Holder[]; boxes: Run[]; source: string}): Target | undefined => {
	for (const holder of holders) {
		const index = holder.statements.findIndex((statement) => statement.start >= box.end);
		const statement = holder.statements[index];
		const previousEnd = holder.statements[index - 1]?.end ?? 0;
		if (statement === undefined || previousEnd > box.start) continue;

		const gap = source.slice(box.end, statement.start);
		const isBelow = hideToolComments(gap).trim() === "" && !/\n[^\S\n]*\n/.test(gap);
		if (!isBelow) continue;

		const declaration = readDeclaration(statement);
		const next = boxes.find((other) => other.start > statement.start)?.start ?? source.length;
		const rest = holder.statements.slice(index).filter(({start}) => start < next);
		const apart = rest.findIndex((item) => readDeclaration(item).kind !== "const");
		const constants = apart < 0 ? rest : rest.slice(0, apart);
		const last = (holder.isInner ? rest.at(-1) : (constants.at(-1) ?? statement)) as SyntaxNode;

		return {holder, statement, declaration, section: rest, constants, code: source.slice(statement.start, last.end)};
	}

	return undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 묶음의 상자가 설명하는 스키마
//
// @desc        이어진 선언의 이름을 이름 줄에 적은 상자인 경우, 그 묶음의 스키마를 반환합니다.
// @constraint  필드를 적은 스키마 하나의 상자는 바로 아래의 스키마만 설명합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNamedSchemas = (box: Box, {constants}: Target): SyntaxNode[] => {
	const names = constants.map((item) => readDeclaration(item).name);
	const isGroupBox = box.rows.some(({name}) => name !== undefined && names.includes(name));

	return isGroupBox ? constants.filter((item) => readDeclaration(item).isSchema) : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// TypeScript 파일의 주석 조회
//
// @desc  구문 분석의 결과에 있는 주석을 상자의 해석에 필요한 글과 위치로 변환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readScriptComments = (comments: Comment[]): SourceComment[] =>
	comments.map(({type, value, start, end}) => ({text: value, isLine: type === "Line", start, end}));

// -----------------------------------------------------------------------------------------------------------------------------------------
// CSS 파일의 주석 조회
//
// @desc  문자열 밖의 주석을 찾아 글과 위치로 변환하며, 한 줄로 닫힌 주석만 줄 주석으로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readStyleComments = (source: string): SourceComment[] =>
	[...source.matchAll(css_comment)]
		.filter(([text]) => text.startsWith("/*"))
		.map((match) => {
			const [comment] = match;
			const text = comment.slice(2, -2);

			return {text, isLine: !text.includes("\n"), start: match.index, end: match.index + comment.length};
		});

// -----------------------------------------------------------------------------------------------------------------------------------------
// CSS 상자의 앞에 있는 코드 조회
//
// @desc  파일의 첫머리에 둘 수 있는 `@charset`, 라이선스 고지, 도구의 지시를 제외한 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readStyleHead = (text: string): string =>
	text
		.replace(css_charset, "")
		.replace(css_comment, (part) => {
			const comment = part.slice(2, -2);

			return part.startsWith("/*") && (legal_notice.test(comment) || tool_comment.test(comment)) ? "" : part;
		})
		.trim();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나를 검사하는 데 필요한 값
//
// indentWidth  상자의 폭을 계산할 때 탭 하나가 차지하는 열의 수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface CheckSourceParams {
	path: string;
	source: string;
	indentWidth: number;
	parseSync: ParseSync;
	toFixCommand: (path: string) => string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나의 검사
//
// @desc     주석과 상자를 확인하며, 위반의 목록과 열을 맞춘 본문을 반환합니다.
// @caution  글에 결함이 있는 상자는 이름과 설명이 잘못 나뉠 수 있으므로, 열을 맞추지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checkSource = ({path, source, indentWidth, parseSync, toFixCommand}: CheckSourceParams): {fixed: string; violations: Violation[]} => {
	const isStyle = path.endsWith(".css");
	const parsed = isStyle ? undefined : parseSync(path, source);
	const errors = parsed?.errors ?? [];
	const program = parsed?.program as unknown as SyntaxNode;
	if (errors.length > 0 && (program.body as SyntaxNode[]).length === 0) {
		return {fixed: source, violations: [{path, line: 1, message: "구문 오류가 있어 검사하지 못했습니다", text: errors[0]?.message ?? ""}]};
	}

	const runs = groupComments(parsed === undefined ? readStyleComments(source) : readScriptComments(parsed.comments), source);
	const boxes = runs.filter((run) => run.isBox && run.isClosed);
	const holders = isStyle ? [] : listHolders(program, source);
	const innerTitles = new Map<Holder, string[]>();
	const described = new Map<SyntaxNode, Run>();
	const edits: {start: number; end: number; text: string}[] = [];
	const violations: Violation[] = [];

	const report = (start: number, message: string) => {
		const line = source.slice(0, start).split("\n").length;
		const [text = ""] = source.slice(start).split(/\r?\n/, 1);

		violations.push({path, line, message, text: box_edge.test(text.replace(/^\/[/*] ?/, "").replace(/ \*\/$/, "")) ? "상자" : text});
	};

	const checkGap = (run: Run) => {
		const lineStart = source.lastIndexOf("\n", run.start - 1) + 1;
		const [previous = ""] = source.slice(0, lineStart).split(/\r?\n/).slice(-2);
		if (lineStart === 0 || previous.trim() === "" || previous.trimEnd().endsWith("{")) return;

		edits.push({start: lineStart, end: lineStart, text: source.endsWith("\r\n", lineStart) ? "\r\n" : "\n"});
		report(run.start, "상자의 위에는 빈 줄을 둡니다. --fix로 넣습니다");
	};

	const checkShape = (run: Run, box: Box) => {
		const indent = source.slice(source.lastIndexOf("\n", run.start - 1) + 1, run.start);
		const [open, close] = isStyle ? ["/* ", " */"] : ["// ", ""];
		const inner = box_width - measureWidth(indent.replaceAll("\t", " ".repeat(indentWidth))) - open.length - close.length;
		const printed = printBox(box, inner);
		const widest = Math.max(...printed.map(measureWidth)) + box_width - inner;

		if (widest > box_width) report(run.start, `한 줄은 들여 쓴 칸을 포함해 ${box_width}열까지입니다(${widest}열)`);

		const lines = printed.map((line) => (isStyle ? `${open}${padText(line, inner)}${close}` : `${open}${line}`.trimEnd()));
		const current = source.slice(run.start, run.end);
		const text = lines.join(`${/\r?\n/.exec(current)?.[0]}${indent}`);
		if (widest > box_width || text === current) return;

		const command = toFixCommand(path);

		edits.push({start: run.start, end: run.end, text});
		report(run.start, `상자의 폭, 열, 줄의 차례가 맞지 않습니다. \`${command}\`로 ${box_width}열에 맞춥니다`);
	};

	const checkPlace = (run: Run, box: Box): string[] => {
		if (isStyle) {
			if (readStyleHead(source.slice(0, run.start)) !== "") report(run.start, "CSS의 상자는 파일 맨 위에 하나를 둡니다");

			return findNameFaults(box.rows, source.slice(run.end));
		}

		const target = findTarget(run, {holders, boxes, source});
		if (target === undefined) return [wrong_place];

		const {holder, statement, declaration, code} = target;
		const hasDesc = box.tags.some((tag) => tag.name === "@desc");
		const earlierTitles = innerTitles.get(holder) ?? [];
		const [owner, limit] = holder.isService ? ["service", service_sections.length] : ["컴포넌트와 훅", inner_box_limit];

		const owned = holder.isInner ? [] : [statement, ...listNamedSchemas(box, target)];

		if (holder.isInner) innerTitles.set(holder, [...earlierTitles, box.title]);
		for (const item of owned) described.set(item, run);

		const findRowFaults = (): string[] => {
			if (holder.isService) return findServiceFaults(box, target, earlierTitles);

			return holder.isInner ? findSectionFaults(box.rows, target) : findNameFaults(box.rows, code);
		};

		return [
			...(test_call.test(code) ? ["테스트와 describe의 위에는 상자를 두지 않습니다"] : []),
			...(holder.isInner && earlierTitles.length >= limit ? [`${owner} 안의 상자는 ${limit}개까지입니다`] : []),
			...(!holder.isInner && declaration.kind === "callable" && !hasDesc ? [`함수의 상자에는 @desc를 적습니다(${declaration.name})`] : []),
			...findRowFaults(),
		];
	};

	for (const run of runs) {
		if (!run.isBox && run === runs[0] && legal_notice.test(run.lines.join("\n"))) continue;
		if (!run.isBox) {
			const place = isStyle ? "CSS의 주석은 파일 맨 위의 상자에만 씁니다. 그" : "주석은 상자에만 씁니다. 위";

			report(run.start, `${place} 상자의 \`@caution  사실 한 문장\` 같은 태그 줄로 옮깁니다`);
			continue;
		}
		if (!run.isClosed) {
			report(run.start, "상자의 아래 선이 없습니다");
			continue;
		}

		const box = parseBox(run.lines);
		const faults = findTextFaults(box, run.lines);

		for (const fault of [...faults, ...checkPlace(run, box)]) report(run.start, fault);

		checkGap(run);

		if (faults.length === 0) checkShape(run, box);
	}

	for (const {statement, name} of isStyle ? [] : listExports(program)) {
		if (!described.has(statement)) report(statement.start, `내보낸 선언 위에 상자를 둡니다(${name})`);
	}

	const fixed = edits.toReversed().reduce((text, edit) => `${text.slice(0, edit.start)}${edit.text}${text.slice(edit.end)}`, source);

	return {fixed, violations: violations.toSorted((left, right) => left.line - right.line)};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 상자 검사를 실행하는 값
//
// isFixed  열을 맞춘 본문을 파일에 저장할지 나타냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface FindOwnFaultsParams {
	parseSync: ParseSync;
	isFixed: boolean;
	toFixCommand: CheckSourceParams["toFixCommand"];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 상자 검사
//
// @desc        파일마다 상자와 주석을 확인하여 위반을 반환합니다.
// @constraint  `isFixed`이면 열을 맞춘 본문을 저장한 후 다시 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findOwnFaults = (paths: string[], params: FindOwnFaultsParams): Violation[] =>
	paths.flatMap((path) => {
		const raw = readFileSync(path, "utf8");
		const source = raw.replace(/^\ufeff/, "");
		if (isGenerated({path, source})) return [];

		const shared = {path, indentWidth: readIndentWidth(path), parseSync: params.parseSync, toFixCommand: params.toFixCommand};
		const result = checkSource({...shared, source});
		if (!params.isFixed || result.fixed === source) return result.violations;

		writeFileSync(path, `${raw.slice(0, raw.length - source.length)}${result.fixed}`);

		return checkSource({...shared, source: result.fixed}).violations;
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 올바른 상자의 예
//
// @desc  상자의 모양을 어긴 위반이 있는 경우, 올바른 상자의 예를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listHints = (violations: Violation[]): string[] =>
	violations.some((violation) => box_hint.test(violation.message)) ? [box_example.join("\n")] : [];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령의 실행
//
// @desc        인자의 파일과 폴더를 검사하여 위반을 출력하며, 위반이 있는 경우 종료 코드를 1로 설정합니다.
// @constraint  `--fix`가 있는 경우, 상자의 열을 맞춘 파일을 저장한 후 다시 검사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const main = async () => {
	if (process.argv.includes(all_option)) return runAll();

	const selected = await loadRules(process.argv.slice(2), import.meta.url);
	if (selected === undefined) return;

	const paths = selected.rest.filter((argument) => argument !== "--fix");
	const parser = await findParser();
	if (paths.length === 0 || parser === undefined) {
		console.error(paths.length === 0 ? usage : missing_parser);
		process.exitCode = fail_code;

		return;
	}

	const files = paths.flatMap((path) => listFiles(path, checked_file));
	const found = findOwnFaults(files, {
		parseSync: parser.parseSync,
		isFixed: selected.rest.includes("--fix"),
		toFixCommand: (path) => `node ${relative(process.cwd(), process.argv[1] ?? "check.ts")} --fix '${relative(process.cwd(), path)}'`,
	});
	const violations = [...found.map(formatViolation), ...runRules(selected.rules, files, parser.parseSync)];

	for (const line of violations) console.log(line);
	for (const line of listHints(found)) console.log(line);

	printSummary(files.length, violations.length);
};

if (isEntry(import.meta.url)) void main();
