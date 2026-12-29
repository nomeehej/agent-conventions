import {parseRuleBody} from "./rule-body.js";
import type {RuleExample} from "./rule-body.js";
import type {LoadedSkillDocument, SkillRule} from "./types.js";

// ----------------------------------------------------------------------------------------
// 길이와 폭의 한도
//
// maxProseWidth           한글은 두 칸이고 `.editorconfig`의 `max_line_length`와 같습니다.
// violationExcerptLength  위반 문구에 옮길 원문의 글자 수입니다.
// boxRuleDashes           `// `와 합쳐 91칸입니다.
// boxContentWidth         상자의 위아래 줄과 같은 폭입니다. 한글은 두 칸입니다.
// ----------------------------------------------------------------------------------------
const maxProseWidth = 120;
const violationExcerptLength = 40;
const boxRuleDashes = 88;
const boxContentWidth = 91;

// `text`, `md` 펜스는 디렉터리 트리와 목록이라 공백으로 들여 씁니다.
const tabIndentedFenceLanguages = new Set(["ts", "tsx", "css", "js", "json"]);

// MDN, React, TypeScript의 한국어 문서에 있는 역어를 쓰고, 없으면 널리 쓰는 외래어를 씁니다.
// `쌓임 맥락`, `단언`, `좁히기`는 그 문서에 있는 역어라 넣지 않습니다.
const bannedTerms: ReadonlyArray<readonly [string, string]> = [
	["분기점", "브레이크포인트"],
	["감속 곡선", "이징"],
	["쌓임 층", "`z-index` 층"],
	["스스로 접히는", "고유 크기"],
	["내재적 크기", "고유 크기"],
	["암묵적", "암시적"],
	["겨냥", "선택자로 잡는다"],
	["DOM 표면", "DOM 속성"],
	["창구", "주입 지점 또는 계약"],
	["지역 사용자 정의 속성", "지역 변수"],
	["화면 낭독기", "스크린 리더"],
	["머리말", "헤더"],
	["꼬리말", "푸터"],
	["늦춘 값", "지연 값"],
	["갱신자", "업데이터"],
	["사용자 동작", "사용자 액션"],
	["검색 매개변수", "search 파라미터"],
	["읽히는 이름", "접근 가능한 이름"],
	["리액트 Query", "React Query"],
	["재대입", "재할당"],
	["미사용 매개변수", "쓰지 않는 매개변수"],
	["써드파티", "서드파티"],
	["비-널", "`null` 아님"],
	["값 묶음", "값 집합"],
	["가름", "부분"],
	["열쇠말", "항목 이름"],
	["캡처에 굽", "캡처에 그려 넣"],
	["쥡니다", "둡니다"],
	["기대는 앞 단계", "선행 단계"],
];

const josaPairs = [
	["이", "가"],
	["은", "는"],
	["을", "를"],
	["과", "와"],
] as const;
const backtickedIdentifierJosa = /`([a-z][a-z0-9/-]{6,})`(이|가|은|는|을|를|과|와)(?![가-힣])/g;

// ----------------------------------------------------------------------------------------
// Correct 예제의 코드에서 잡는 꼴
//
// objectLiteralMethod    `this`가 묶이는 축약형입니다. 이펙트의 이름 있는 함수는 뺍니다.
// emptyVerbDeclaration   우리가 짓는 선언만 봅니다. 외부 함수의 호출은 잡지 않습니다.
// lookupEmptyFallback    조회 바로 뒤의 0과 빈 문자열은 허용합니다.
// handRolledValueHelper  `.toSorted(`는 키로 적지 못하는 비교에 쓰므로 잡지 않습니다.
// blockComment           줄 표기(`[!code …]`)를 적은 블록 주석은 뺍니다.
// stringLiteral          먼저 비워야 `"**/api/**"`를 블록 주석으로 읽지 않습니다.
// ----------------------------------------------------------------------------------------
const objectLiteralMethod = /^\t+[a-z]\w*\((?!function\b)[^)]*\)\s*(?::\s*[^{]+?)?\s*\{\s*$/;
const emptyVerbDeclaration = /^\s*(?:export\s+)?const\s+(make|process|manage|do|perform|execute)[A-Z]/;
const relativeImport = /^\s*import\s[^"']*["']\.\.?\//;
const objectDestructuringDeclaration = /^\s*(?:const|let|var)\s*\{/;
const objectDestructuringParameter = /=\s*(?:async\s*)?\(\s*\{[^}]*\}\s*(?::|\))/;
const nonButtonClick = /<(?:li|div|span|td|tr|section|article)\b[^>]*\bonClick=/;
const literalFallback = /(?:\?\?|\|\|)\s*(?:"[^"]*"|'[^']*'|\d+(?:\.\d+)?|\{\})/;
const lookupEmptyFallback = /(?:\.(?:get|at|find)\(.*\)|\])\s*\?\?\s*(?:""|0(?![\d.]))/;
const handRolledValueHelper = /(?<!to)\.sort\(|\.reduce\(|Array\.from\(new Set|\[\.\.\.new Set/;
const blockComment = /\/\*(?!\s*\[!code [^\]]+\]\s*\*\/)/;
const stringLiteral = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g;
const jsxBranchTernary = /\?\s*\(\n[\s\S]*?\n\s*\)\s*:\s*\(/;
const coreTokenFallback = /var\(--app-[a-z0-9-]+\s*,/;

// ----------------------------------------------------------------------------------------
// 주석 상자를 읽는 꼴
//
// codeMarkerLine   표시할 줄 바로 위에 붙으므로 상자 위의 빈 줄을 볼 때 건너뜁니다.
// boxRow           이름과 설명이 있는 줄입니다. 괄호의 폭이 설명이 시작하는 칸입니다.
// boxContinuation  설명만 이어지는 줄입니다.
// ----------------------------------------------------------------------------------------
const boxRule = /^\s*\/\/ -+$/;
const cssBoxRule = /^\s*\/\* -{3,} \*\/$/;
const codeMarkerLine = /^\s*(?:\/\/|\{\/\*)\s*\[!code [^\]]+\]/;
const boxRow = /^(\/\/ \S(?:.*?\S)? {2,})\S/;
const boxContinuation = /^(\/\/ {2,})\S/;

// `@hono/zod-openapi`는 서버 예제의 스택이라 이름을 지운 본문에서 `zod`를 찾습니다.
const serverSchemaPackage = "@hono/zod-openapi";
const foreignStackTerms = ["ag-grid", "echarts", "EChartsType", "antd", "zod", "dataSource=", "treeData=", "UploadFile"];

// 조사는 앞말에 붙여 씁니다(한글 맞춤법 제41항).
const spacedJosaAfterLatin = /(?<![`\w/-])[A-Za-z][A-Za-z0-9_-]+ (?:로|가|를|은|는|이|와|과|의|에|도|만)(?=[\s,.)])/;

// CONTRIBUTING 3.5의 표에서 정규식으로 셀 수 있는 항목만 있습니다.
const sentenceFaults: ReadonlyArray<readonly [RegExp, string]> = [
	[/[·ㆍ‧∙]/, "가운뎃점은 쓰지 않는다"],
	[/[—―]/, "줄표는 쓰지 않는다"],
	[/(?<![가-힣])및(?![가-힣])/, '"및" 대신 "와", "과"로 잇는다'],
	[/(?:보여|되어|불려|쓰여|읽혀|놓여|잊혀|바뀌어|열려|닫혀|나뉘어|묶여|섞여|잘려|잠겨)(?:지|집|져|진|질)/, "이중 피동은 쓰지 않는다"],
	[/(?<=[가-힣 ])(?:함|됨|(?<![다처마])음)\.$/, "문장을 개조식 끝맺음으로 맺지 않는다"],
	[/(?<![가-힣])(?:고르(?!게)|고른|고를|고릅|골라|골랐|고름)/, '"고르다" 대신 "선택하다"를 쓴다'],
	[/(?<![가-힣])(?:늙|자라[는고나며]|자랍|핑계|비대)|살아 ?있|죽은 코드|[가이] 사는 |먹지 않|삼키/, "사물에 생물의 동작을 쓰지 않는다"],
];

// Unicode East Asian Width의 Wide와 Fullwidth 구간입니다.
const wideCodePointRanges = {
	hangulJamo: {first: 0x1100, last: 0x115f},
	cjk: {first: 0x2e80, last: 0xa4cf},
	hangulSyllable: {first: 0xac00, last: 0xd7a3},
	cjkCompatibility: {first: 0xf900, last: 0xfaff},
	verticalForm: {first: 0xfe30, last: 0xfe6f},
	fullwidthForm: {first: 0xff00, last: 0xff60},
	fullwidthSign: {first: 0xffe0, last: 0xffe6},
} as const;

// displayWidth("abc") → 3
// displayWidth("한글") → 4
// displayWidth("") → 0
const displayWidth = (text: string): number => {
	let width = 0;

	for (const character of text) {
		const codePoint = character.codePointAt(0) ?? 0;
		const isWide = Object.values(wideCodePointRanges).some((range) => codePoint >= range.first && codePoint <= range.last);
		width += isWide ? 2 : 1;
	}

	return width;
};

const boxColumnOf = (row: string): number => displayWidth((boxRow.exec(row) ?? boxContinuation.exec(row))?.[1] ?? "");

export const findBoxViolations = (lines: readonly string[]): string[] => {
	const violations: string[] = [];
	const ruleIndexes = lines.flatMap((line, index) => (boxRule.test(line) ? [index] : []));

	if (ruleIndexes.length % 2 !== 0) violations.push("주석 상자는 위아래 대시 줄이 짝을 이룬다");

	for (let pair = 0; pair + 1 < ruleIndexes.length; pair += 2) {
		const open = ruleIndexes[pair] ?? 0;
		const close = ruleIndexes[pair + 1] ?? 0;
		const box = lines.slice(open, close + 1).map((line) => line.trim());
		const [title = "", gap = "", ...rows] = box.slice(1, -1);
		const above = lines
			.slice(0, open)
			.reverse()
			.find((line) => !codeMarkerLine.test(line));
		const nameRows = rows.filter((row) => boxRow.test(row));
		const isShaped = /^\/\/ \S/.test(title) && gap === "//" && nameRows.length > 0 && rows.every((row) => boxColumnOf(row) > 0);

		if (box.some((line) => boxRule.test(line) && line.length !== boxRuleDashes + "// ".length)) {
			violations.push(`주석 상자 줄은 // 뒤 대시 ${boxRuleDashes}개다: "${title}"`);
		}

		if (!isShaped) {
			violations.push(`주석 상자는 제목, 빈 // 줄, 이름과 설명을 한 줄에 둔 줄이다: "${title}"`);
		} else if (new Set(rows.map(boxColumnOf)).size > 1 || !nameRows.some((row) => /^\/\/ \S(?:.*?\S)? {2}\S/.test(row))) {
			violations.push(`주석 상자의 설명은 가장 긴 이름 뒤 두 칸에 맞춘다: "${title}"`);
		}

		if (box.some((line) => displayWidth(line) > boxContentWidth)) violations.push(`주석 상자는 ${boxContentWidth}칸 이하다: "${title}"`);

		if (above !== undefined && !/^$|\{$/.test(above.trim())) violations.push(`주석 상자 위에는 빈 줄을 둔다: "${title}"`);

		if ((lines[close + 1] ?? "").trim() === "") violations.push(`주석 상자 바로 아래는 코드다: "${title}"`);
	}

	return violations;
};

const collectRuleViolations = (rule: SkillRule): string[] => {
	const violations: string[] = [];
	const parsed = parseRuleBody(rule.body);

	for (const bullet of rule.appliesWhenBullets ?? []) {
		const trimmed = bullet.trim();

		if (trimmed.startsWith("제외:")) {
			if (!trimmed.endsWith("경우")) violations.push(`appliesWhen 제외 불렛은 "경우"로 끝맺는다: "${trimmed}"`);
		} else if (!trimmed.endsWith("때")) {
			violations.push(`appliesWhen 불렛은 "때"로 끝맺는다: "${trimmed}"`);
		}
	}

	for (const node of parsed.prose) {
		if (node.type !== "line" || node.text.startsWith("|")) continue;

		if (displayWidth(node.text) > maxProseWidth) {
			violations.push(`산문 ${maxProseWidth}칸 초과(${displayWidth(node.text)}칸): "${node.text.slice(0, violationExcerptLength)}…"`);
		}
	}

	for (const example of parsed.examples) {
		const label = example.label.trim();

		if (label !== "" && !label.endsWith("니다")) violations.push(`예시 라벨은 합쇼체 "~니다"로 끝맺는다: "${label}"`);
	}

	const pairSlots = new Map<number, Partial<Record<RuleExample["kind"], RuleExample>>>();

	for (const example of parsed.examples) {
		if (example.pair === undefined) continue;

		const slot = pairSlots.get(example.pair) ?? {};

		if (slot[example.kind] !== undefined) {
			violations.push(`짝 번호 ${example.pair}에 ${example.kind === "incorrect" ? "Incorrect" : "Correct"}가 둘이다`);
		}

		slot[example.kind] = example;
		pairSlots.set(example.pair, slot);
	}

	for (const [pairNumber, slot] of pairSlots) {
		const {incorrect, correct} = slot;
		if (incorrect === undefined || correct === undefined) {
			violations.push(`짝 번호 ${pairNumber}는 Incorrect 와 Correct 가 하나씩 있어야 한다`);
			continue;
		}

		// Correct만 파일 여럿으로 나뉘는 짝이 있어 블록 수는 보지 않습니다.
		incorrect.blocks.forEach((block, index) => {
			const counterpart = correct.blocks[index];

			if (counterpart !== undefined && counterpart.lang !== block.lang) {
				violations.push(`짝 번호 ${pairNumber}의 ${index + 1}번째 블록 언어가 다르다(${block.lang}:${counterpart.lang})`);
			}
		});
	}

	const exampleShape = (example: RuleExample): string => example.blocks.map((block) => block.lang).join("+");
	let phase = 0;
	let expectedPair = 1;

	parsed.examples.forEach((example, index) => {
		const next = parsed.examples[index + 1];

		if (example.pair !== undefined) {
			if (example.kind === "incorrect") {
				if (phase > 0) violations.push(`짝 ${example.pair}는 홀로 선 예시보다 앞에 온다`);

				if (example.pair !== expectedPair) violations.push(`짝 번호는 1부터 차례로 붙인다(${expectedPair} 자리에 ${example.pair})`);

				if (next === undefined || next.kind !== "correct" || next.pair !== example.pair) {
					violations.push(`Incorrect ${example.pair} 바로 뒤에 Correct ${example.pair}가 와야 한다`);
				}

				expectedPair = example.pair + 1;
			}

			return;
		}
		if (example.kind === "incorrect") {
			if (phase > 1) violations.push("홀로 선 Incorrect 는 홀로 선 Correct 보다 앞에 온다");

			phase = 1;

			if (next !== undefined && next.kind === "correct" && next.pair === undefined && exampleShape(next) === exampleShape(example)) {
				violations.push(`모양이 같은 Incorrect, Correct 가 붙어 있으면 짝 번호를 단다(${index + 1}번째 예시)`);
			}

			return;
		}

		phase = 2;
	});

	for (const example of parsed.examples) {
		for (const block of example.blocks) {
			if (tabIndentedFenceLanguages.has(block.lang)) {
				const spaceIndented = block.code.split("\n").filter((line) => line.startsWith(" ") && !/^ \*/.test(line));

				if (spaceIndented.length > 0) violations.push(`코드 펜스 인덴트는 탭이다(${block.lang}, ${spaceIndented.length}줄)`);
			}

			if (example.kind === "correct" && block.lang === "css") {
				if (coreTokenFallback.test(block.code)) violations.push("Correct 예제는 공통 토큰 `--app-*`에 대체값을 두지 않는다");

				for (const line of block.code.split("\n")) {
					if (/\/\*/.test(line) && !/\*\//.test(line)) {
						violations.push(`Correct 예제의 CSS 주석은 줄마다 /* */로 닫는다: "${line.trim().slice(0, violationExcerptLength)}"`);
					}

					if (cssBoxRule.test(line)) violations.push("Correct 예제의 CSS에는 주석 상자를 두지 않는다");
				}

				const mediaIndex = block.code.indexOf("@media");

				if (mediaIndex >= 0 && block.code.slice(mediaIndex).includes("&:hover")) {
					violations.push("Correct 예제의 `&:hover`는 `@media` 안이 아니라 기본 블록에 둔다");
				}
			}

			if (example.kind !== "correct" || (block.lang !== "ts" && block.lang !== "tsx")) continue;

			// 클래스 메서드는 축약형이 규범이므로 클래스가 든 펜스에서는 축약형 검사를 끕니다.
			const hasClass = /^\s*(?:export\s+)?(?:abstract\s+)?class\s/m.test(block.code);

			if (block.code.includes("mutateAsync") && !/\btry\s*\{/.test(block.code)) {
				violations.push("Correct 예제의 `mutateAsync`는 `try`/`catch`와 함께 쓴다");
			}

			if (jsxBranchTernary.test(block.code)) violations.push("Correct 예제는 JSX 요소 둘을 삼항으로 선택하지 않고 `&&` 두 줄로 적는다");

			const lines = block.code.split("\n");

			violations.push(...findBoxViolations(lines).map((violation) => `Correct 예제의 ${violation}`));

			for (const line of lines) {
				if (nonButtonClick.test(line)) violations.push(`Correct 예제에서 누르는 요소는 button 이다: "${line.trim()}"`);

				if (literalFallback.test(line) && !lookupEmptyFallback.test(line)) {
					violations.push(
						`Correct 예제의 \`??\`, \`||\` 오른쪽은 선언된 이름, 빈 목록, 조회 바로 뒤의 0과 빈 문자열이다: "${line.trim()}"`,
					);
				}

				if (handRolledValueHelper.test(line)) {
					violations.push(`Correct 예제의 값 보조는 es-toolkit(sortBy, sumBy, uniq)이다: "${line.trim()}"`);
				}

				if (blockComment.test(line.replace(stringLiteral, '""'))) {
					violations.push(`Correct 예제의 주석은 // 줄 주석이다. /* */, /** */, JSX {/* */}를 쓰지 않는다: "${line.trim()}"`);
				}

				if (/^\s*(?:export\s+)?function\s/.test(line)) violations.push(`Correct 예제는 함수를 화살표 const로 선언한다: "${line.trim()}"`);

				if (!hasClass && objectLiteralMethod.test(line)) violations.push(`Correct 예제의 객체 멤버는 화살표 프로퍼티다: "${line.trim()}"`);

				if (objectDestructuringDeclaration.test(line) || objectDestructuringParameter.test(line)) {
					violations.push(`Correct 예제는 객체를 구조분해하지 않고 체인으로 읽는다: "${line.trim()}"`);
				}

				const emptyVerb = emptyVerbDeclaration.exec(line);

				if (emptyVerb !== null) {
					violations.push(`Correct 예제의 함수 이름은 결과를 말한다. "${emptyVerb[1]}"는 첫 동사로 쓰지 않는다: "${line.trim()}"`);
				}

				if (line.includes('className="')) violations.push(`Correct 예제의 className은 clsx()로 조립한다: "${line.trim()}"`);

				if (line.includes("(props: {")) violations.push(`Correct 예제의 프롭스 타입은 컴포넌트 위에 선언한다: "${line.trim()}"`);

				// `naming-import-by-absolute-path`가 `.css`만 상대경로로 정합니다.
				if (relativeImport.test(line) && !line.includes(".css")) violations.push(`Correct 예제의 가져오기는 절대경로다: "${line.trim()}"`);
			}
		}
	}

	for (const [banned, replacement] of bannedTerms) {
		if (searchableText(rule).includes(banned)) violations.push(`"${banned}"은 이 저장소만 쓰는 말이다. "${replacement}"로 쓴다`);
	}

	const bodyWithoutServerStack = rule.body.replaceAll(serverSchemaPackage, "");

	for (const term of foreignStackTerms) {
		if (bodyWithoutServerStack.includes(term)) {
			violations.push(`"${term}"은 예제 스택 밖 이름이다. @mui, react-query, es-toolkit 어휘로 바꾼다`);
		}
	}

	for (const node of parsed.prose) {
		if (node.type === "line" && spacedJosaAfterLatin.test(node.text)) {
			violations.push(`조사는 붙여 쓴다: "${node.text.slice(0, violationExcerptLength)}…"`);
		}
	}

	const sentences = [
		rule.titleKo,
		rule.impactDescription,
		...(rule.appliesWhenBullets ?? [rule.appliesWhen]),
		...parsed.prose.flatMap((node) => (node.type === "line" ? [node.text] : [])),
		...parsed.examples.map((example) => example.label),
	].filter((text) => text !== undefined);

	for (const sentence of sentences) {
		const plain = sentence.replace(/`[^`]*`/g, "").replace(/\|\s*—\s*(?=\|)/g, "|");

		for (const [fault, message] of sentenceFaults) {
			if (fault.test(plain)) violations.push(`${message}: "${sentence.slice(0, violationExcerptLength)}…"`);
		}
	}

	return violations;
};

const searchableText = (rule: SkillRule): string =>
	[rule.titleKo, rule.impactDescription, ...(rule.appliesWhenBullets ?? []), rule.body].join("\n");

// 받침은 식별자마다 하나라 조사가 갈리면 한쪽은 틀립니다. 어느 쪽이 맞는지는 사람이 정합니다.
const collectJosaConflicts = (document: LoadedSkillDocument): string[] => {
	const seen = new Map<string, Map<string, string>>();
	const conflicts: string[] = [];

	for (const rule of document.rules) {
		for (const match of rule.body.matchAll(backtickedIdentifierJosa)) {
			const [, identifier, josa] = match;
			const byJosa = seen.get(identifier) ?? new Map<string, string>();
			byJosa.set(josa, rule.fileName);
			seen.set(identifier, byJosa);
		}
	}

	for (const [identifier, byJosa] of seen) {
		for (const pair of josaPairs) {
			const used = pair.filter((josa) => byJosa.has(josa));

			if (used.length > 1) {
				const where = used.map((josa) => `"${josa}"(${byJosa.get(josa)})`).join(" vs ");
				conflicts.push(`  \`${identifier}\` 뒤 조사가 갈린다: ${where}`);
			}
		}
	}

	return conflicts;
};

export const assertRuleDiscipline = (document: LoadedSkillDocument): void => {
	const failures: string[] = [];

	// Incorrect 예제는 일부러 규칙을 어기므로 Correct 예제만 봅니다.
	for (const rule of document.rules) {
		for (const violation of collectRuleViolations(rule)) {
			failures.push(`  ${rule.fileName}: ${violation}`);
		}
	}

	failures.push(...collectJosaConflicts(document));

	if (failures.length > 0) throw new Error(`${document.skillName}: rule discipline 위반 ${failures.length}건\n${failures.join("\n")}`);
};
