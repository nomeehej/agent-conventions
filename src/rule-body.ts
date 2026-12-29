// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 본문의 형식
//
// examplePattern  예시의 라벨입니다. `clsx()`처럼 괄호가 있는 라벨도 포함되도록, 마지막 `)`까지 찾습니다.
//
// @caution  examplePattern의 `.+`를 `[^)]*`로 바꾸면 괄호가 있는 라벨을 찾지 못해, 그 예시가 앞의 예시에 합쳐집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const fenceMarker = "```";
const examplePattern = /^\*\*(Incorrect|Correct)(?:\s+(\d+))?\s*(?:\((.+)\))?\s*:?\*\*/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예시의 코드 블록
//
// lang  코드 펜스에 적힌 언어입니다. 없는 경우, `text`입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleCodeBlock {
	lang: string;
	code: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예시의 라벨과 코드
//
// label  라벨의 괄호 안에 적힌 글입니다. 없는 경우, 빈 문자열입니다.
// pair   `**Incorrect 1**`에 적힌 번호입니다. 짝이 없는 예시에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleExample {
	kind: "incorrect" | "correct";
	label: string;
	blocks: RuleCodeBlock[];
	pair?: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 산문의 구성 단위
//
// @desc  산문의 한 줄이나 산문에 포함된 코드 블록 하나입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type RuleProseNode = {type: "line"; text: string} | {type: "code"; lang: string; code: string};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 본문의 해석 결과
//
// prose  첫 예시의 라벨 앞에 있는 글입니다. 표와 흐름도도 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ParsedRuleBody {
	prose: RuleProseNode[];
	examples: RuleExample[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제목과 Impact 줄의 제거
//
// @desc  규칙의 제목과 Impact 줄을 제외한 산문을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const stripLeadingHeading = (prose: RuleProseNode[]): RuleProseNode[] => {
	let headingDropped = false;

	return prose.filter((node) => {
		if (node.type !== "line") return true;
		if (!headingDropped && node.text.startsWith("## ")) {
			headingDropped = true;
			return false;
		}

		return !node.text.startsWith("**Impact:");
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 앞뒤 빈 줄의 제거
//
// @desc  산문의 처음과 끝에 있는 빈 줄을 제외하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const trimBlankEdges = (prose: RuleProseNode[]): RuleProseNode[] => {
	const isBlank = (node: RuleProseNode): boolean => node.type === "line" && node.text.trim() === "";
	let start = 0;
	let end = prose.length;

	while (start < end && isBlank(prose[start] as RuleProseNode)) {
		start += 1;
	}

	while (end > start && isBlank(prose[end - 1] as RuleProseNode)) {
		end -= 1;
	}

	return prose.slice(start, end);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 본문의 해석
//
// @desc        규칙의 본문을 산문과 예시로 나누어 반환하며, 제목과 Impact 줄은 제외합니다.
// @constraint  코드에 포함된 짧은 펜스에서 끊기지 않도록, 여는 펜스보다 짧은 펜스는 닫는 펜스로 처리하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseRuleBody = (body: string): ParsedRuleBody => {
	const lines = body.replace(/\r\n/g, "\n").split("\n");
	const prose: RuleProseNode[] = [];
	const examples: RuleExample[] = [];
	let current: RuleExample | undefined;
	let index = 0;

	while (index < lines.length) {
		const line = lines[index] ?? "";
		const matched = examplePattern.exec(line);
		if (matched) {
			current = {kind: matched[1] === "Incorrect" ? "incorrect" : "correct", label: (matched[3] ?? "").trim(), blocks: []};

			if (matched[2] !== undefined) current.pair = Number(matched[2]);

			examples.push(current);
			index += 1;
			continue;
		}
		if (line.startsWith(fenceMarker)) {
			const opener = /^`+/.exec(line)?.[0] ?? fenceMarker;
			const lang = line.slice(opener.length).trim() || "text";
			const buffer: string[] = [];
			index += 1;

			while (index < lines.length && !new RegExp(`^\`{${opener.length},}\\s*$`).test(lines[index] ?? "")) {
				buffer.push(lines[index] ?? "");
				index += 1;
			}

			const block = {lang, code: buffer.join("\n")};

			if (current === undefined) prose.push({type: "code", ...block});
			else current.blocks.push(block);

			index += 1;
			continue;
		}

		if (current === undefined) prose.push({type: "line", text: line});

		index += 1;
	}

	return {prose: trimBlankEdges(stripLeadingHeading(prose)), examples};
};
