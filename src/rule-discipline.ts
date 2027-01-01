import {parseRuleGist} from "./layers.js";
import {parseRuleBody} from "./rule-body.js";
import type {RuleExample} from "./rule-body.js";
import type {LoadedSkillDocument, SkillRule} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙의 문장과 예제를 확인하는 기준
//
// maxProseWidth              산문의 최대 폭입니다. `.editorconfig`의 `max_line_length`와 같습니다.
// violationExcerptLength     위반 문구에 포함하는 원문의 글자 수입니다.
// tabIndentedFenceLanguages  `text`와 `md`는 폴더 구조와 목록에 공백을 사용하므로 제외합니다.
// bannedTerms                쓰지 않는 말과 바꿀 말의 짝입니다.
// objectLiteralMethod        객체의 축약형 메서드입니다. 이펙트에 전달하는 이름 있는 함수는 제외합니다.
// emptyVerbDeclaration       직접 선언한 이름만 찾습니다. 외부 함수의 호출은 제외합니다.
// fixturePath                `make`를 허용하는 fixture와 mock의 파일입니다.
// lookupEmptyFallback        조회 바로 뒤에 허용하는 0과 빈 문자열입니다.
// handRolledValueHelper      `.toSorted(`는 키로 적을 수 없는 비교에 사용하므로 제외합니다.
// blockComment               줄 표기(`[!code …]`)만 있는 블록 주석은 제외합니다.
// stringLiteral              `"**/api/**"`를 블록 주석으로 읽지 않도록, 주석을 찾기 전에 비웁니다.
// serverSchemaPackage        서버 예제의 패키지입니다. foreignStackTerms를 찾기 전에 본문에서 제거합니다.
// foreignStackTerms          예제에 사용하지 않는 라이브러리의 이름과 속성입니다.
// spacedJosaAfterLatin       띄어 쓴 조사입니다. 조사는 앞말에 붙여 씁니다(한글 맞춤법 제41항).
// sentenceFaults             CONTRIBUTING 3.5의 표에서 정규식으로 찾을 수 있는 항목만 포함합니다.
// wideCodePointRanges        Unicode East Asian Width의 Wide와 Fullwidth 범위입니다.
//
// @constraint  bannedTerms의 바꿀 말은 MDN, React, TypeScript의 한국어 문서에서 찾고, 없는 경우 널리 쓰는 외래어로 정합니다.
// @constraint  `쌓임 맥락`, `단언`, `좁히기`는 그 문서에 있는 말이므로 bannedTerms에 추가하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const maxProseWidth = 120;
const violationExcerptLength = 40;
const tabIndentedFenceLanguages = new Set(["ts", "tsx", "css", "js", "json"]);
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
const objectLiteralMethod = /^\t+[a-z]\w*\((?!function\b)[^)]*\)\s*(?::\s*[^{]+?)?\s*\{\s*$/;
const emptyVerbDeclaration =
	/^\s*(?:export\s+)?const\s+(make|process|manage|do|perform|execute|construct|assemble|compose|retrieve|obtain|convert|transform|map|compute|calc|choose|select|verify|guess|infer)[A-Z]/;
const fixturePath = /^\/\/ \S*\/(?:_fixture|mock)\//;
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
const serverSchemaPackage = "@hono/zod-openapi";
const foreignStackTerms = ["ag-grid", "echarts", "EChartsType", "antd", "zod", "dataSource=", "treeData=", "UploadFile"];
const spacedJosaAfterLatin = /(?<![`\w/-])[A-Za-z][A-Za-z0-9_-]+ (?:로|가|를|은|는|이|와|과|의|에|도|만)(?=[\s,.)])/;
const sentenceFaults: ReadonlyArray<readonly [RegExp, string]> = [
	[/[·ㆍ‧∙]/, "가운뎃점은 쓰지 않는다"],
	[/[—―]/, "줄표는 쓰지 않는다"],
	[/(?<![가-힣])및(?![가-힣])/, '"및" 대신 "와", "과"로 잇는다'],
	[/(?:보여|되어|불려|쓰여|읽혀|놓여|잊혀|바뀌어|열려|닫혀|나뉘어|묶여|섞여|잘려|잠겨)(?:지|집|져|진|질)/, "이중 피동은 쓰지 않는다"],
	[/(?<=[가-힣 ])(?:함|됨|(?<![다처마])음)\.$/, "문장을 개조식 끝맺음으로 맺지 않는다"],
	[/(?<![가-힣])(?:고르(?!게)|고른|고를|고릅|골라|골랐|고름)/, '"고르다" 대신 "선택하다"를 쓴다'],
	[/(?<![가-힣])(?:늙|자라[는고나며]|자랍|핑계|비대)|살아 ?있|죽은 코드|[가이] 사는 |먹지 않|삼키/, "사물에 생물의 동작을 쓰지 않는다"],
];
const wideCodePointRanges = {
	hangulJamo: {first: 0x1100, last: 0x115f},
	cjk: {first: 0x2e80, last: 0xa4cf},
	hangulSyllable: {first: 0xac00, last: 0xd7a3},
	cjkCompatibility: {first: 0xf900, last: 0xfaff},
	verticalForm: {first: 0xfe30, last: 0xfe6f},
	fullwidthForm: {first: 0xff00, last: 0xff60},
	fullwidthSign: {first: 0xffe0, last: 0xffe6},
} as const;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글의 표시 폭 계산
//
// @desc     한글과 전각 문자를 두 칸으로 계산한 폭을 반환합니다.
// @example  ("abc") → 3
// @example  ("한글") → 4
// -----------------------------------------------------------------------------------------------------------------------------------------
const displayWidth = (text: string): number => {
	let width = 0;

	for (const character of text) {
		const codePoint = character.codePointAt(0) ?? 0;
		const isWide = Object.values(wideCodePointRanges).some((range) => codePoint >= range.first && codePoint <= range.last);
		width += isWide ? 2 : 1;
	}

	return width;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 요지의 예를 예시로 변환
//
// @desc  두 층 스킬의 요지 아래 코드가 Correct 예제와 같은 기준을 지키도록, 예시로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listGistExamples = (rule: SkillRule): RuleExample[] => {
	const example = rule.layer === undefined ? undefined : parseRuleGist(rule.body).example;
	if (example === undefined) return [];

	return [{kind: "correct", label: "", blocks: [example]}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 하나의 위반 조회
//
// @desc        규칙의 산문, 적용 조건, 예시의 짝, 코드를 확인하며, 위반마다 문구를 반환합니다.
// @constraint  Incorrect 예제는 의도적으로 규칙을 위반하므로, 들여쓰기와 금지한 낱말을 제외한 코드의 내용은 Correct 예제만 확인합니다.
// @constraint  Correct만 여러 파일로 나뉘는 짝이 있으므로, 짝의 블록 수는 확인하지 않습니다.
// @constraint  클래스의 메서드는 축약형으로 적으므로, 클래스가 있는 코드에서는 objectLiteralMethod를 확인하지 않습니다.
// @constraint  `naming-import-by-absolute-path`에 따라, `.css`는 상대 경로로 가져와도 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

	for (const example of [...parsed.examples, ...listGistExamples(rule)]) {
		for (const block of example.blocks) {
			if (tabIndentedFenceLanguages.has(block.lang)) {
				const spaceIndented = block.code.split("\n").filter((line) => line.startsWith(" ") && !/^ \*/.test(line));

				if (spaceIndented.length > 0) violations.push(`코드 펜스 인덴트는 탭이다(${block.lang}, ${spaceIndented.length}줄)`);
			}

			if (example.kind === "correct" && block.lang === "css") {
				if (coreTokenFallback.test(block.code)) violations.push("Correct 예제는 공통 토큰 `--app-*`에 대체값을 두지 않는다");

				const mediaIndex = block.code.indexOf("@media");

				if (mediaIndex >= 0 && block.code.slice(mediaIndex).includes("&:hover")) {
					violations.push("Correct 예제의 `&:hover`는 `@media` 안이 아니라 기본 블록에 둔다");
				}
			}

			if (example.kind !== "correct" || (block.lang !== "ts" && block.lang !== "tsx")) continue;

			const hasClass = /^\s*(?:export\s+)?(?:abstract\s+)?class\s/m.test(block.code);

			if (block.code.includes("mutateAsync") && !/\btry\s*\{/.test(block.code)) {
				violations.push("Correct 예제의 `mutateAsync`는 `try`/`catch`와 함께 쓴다");
			}

			if (jsxBranchTernary.test(block.code)) violations.push("Correct 예제는 JSX 요소 둘을 삼항으로 선택하지 않고 `&&` 두 줄로 적는다");

			const lines = block.code.split("\n");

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

				if (emptyVerb !== null && !(emptyVerb[1] === "make" && fixturePath.test(block.code))) {
					violations.push(`Correct 예제의 함수 이름은 결과를 말한다. "${emptyVerb[1]}"는 첫 동사로 쓰지 않는다: "${line.trim()}"`);
				}

				if (line.includes('className="')) violations.push(`Correct 예제의 className은 clsx()로 조립한다: "${line.trim()}"`);

				if (line.includes("(props: {")) violations.push(`Correct 예제의 프롭스 타입은 컴포넌트 위에 선언한다: "${line.trim()}"`);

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
		rule.readWhen,
	].filter((text) => text !== undefined);

	for (const sentence of sentences) {
		const plain = sentence.replace(/`[^`]*`/g, "").replace(/\|\s*—\s*(?=\|)/g, "|");

		for (const [fault, message] of sentenceFaults) {
			if (fault.test(plain)) violations.push(`${message}: "${sentence.slice(0, violationExcerptLength)}…"`);
		}
	}

	return violations;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 쓰지 않는 말을 찾을 글의 조회
//
// @desc  규칙의 한국어 제목, Impact 설명, 적용 조건, 본문, 원문을 읽을 조건을 이은 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const searchableText = (rule: SkillRule): string =>
	[rule.titleKo, rule.impactDescription, ...(rule.appliesWhenBullets ?? []), rule.body, rule.readWhen].join("\n");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 조사가 다른 식별자의 조회
//
// @desc     같은 식별자의 뒤에 `이`와 `가`처럼 짝이 되는 조사가 모두 쓰인 경우, 조사와 파일명을 문구로 반환합니다.
// @caution  어느 조사가 맞는지는 판정하지 않으므로, 식별자의 발음에 따라 직접 정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 문장과 예제 확인
//
// @desc  스킬의 모든 규칙을 확인하며, 위반이 있는 경우 모든 위반을 하나의 오류로 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRuleDiscipline = (document: LoadedSkillDocument): void => {
	const failures: string[] = [];

	for (const rule of document.rules) {
		for (const violation of collectRuleViolations(rule)) {
			failures.push(`  ${rule.fileName}: ${violation}`);
		}
	}

	failures.push(...collectJosaConflicts(document));

	if (failures.length > 0) throw new Error(`${document.skillName}: rule discipline 위반 ${failures.length}건\n${failures.join("\n")}`);
};
