const fenceMarker = "```";

// 코드 펜스에 언어를 적지 않았으면 lang은 "text"입니다.
export interface RuleCodeBlock {
	lang: string;
	code: string;
}

// ----------------------------------------------------------------------------------------
// 예시 라벨 하나와 딸린 코드
//
// label  라벨의 괄호 안 글입니다. 없으면 빈 문자열입니다.
// pair   `**Incorrect 1**`의 1입니다. 짝이 없는 예시에는 없습니다.
// ----------------------------------------------------------------------------------------
export interface RuleExample {
	kind: "incorrect" | "correct";
	label: string;
	blocks: RuleCodeBlock[];
	pair?: number;
}

export type RuleProseNode = {type: "line"; text: string} | {type: "code"; lang: string; code: string};

// prose에는 첫 예시 라벨 앞의 표와 흐름도도 들어갑니다.
export interface ParsedRuleBody {
	prose: RuleProseNode[];
	examples: RuleExample[];
}

// 라벨에 `clsx()`, `:is()`처럼 괄호가 들어가므로 마지막 `)`까지 잡습니다.
// `[^)]*`로 바꾸면 라벨을 못 찾아 예시가 앞 예시에 붙습니다.
const examplePattern = /^\*\*(Incorrect|Correct)(?:\s+(\d+))?\s*(?:\((.+)\))?\s*:?\*\*/;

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
			// 안쪽의 더 짧은 펜스는 코드이므로 여는 펜스와 길이가 같거나 긴 것만 닫는 펜스로 봅니다.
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
