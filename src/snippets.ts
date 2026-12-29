import {readFileSync} from "node:fs";
import path from "node:path";

// 제약: for-humanity가 읽는 `<<< ./path.ext#region 메타` 문법과 같아야 합니다.
export const snippetLinePattern = /^<<<\s+(\S+?)(?:#([\w-]+))?(?:\s+(.+?))?\s*$/;

const regionLinePattern = /^\s*\S*\s*#(?:end)?region\s+[\w-]+/;

// 줄 표기는 사람용 사이트에서만 뜻이 있어 에이전트가 읽는 산출물에서는 지웁니다.
const notationOnlyLinePattern = /^\s*\{?\s*(?:\/\/|#|\/\*|<!--)\s*\[!code [^\]]*\]\s*(?:\*\/|-->)?\s*\}?\s*$/;

const notationSuffixPattern = /\s*(?:(?:\/\/|#)\s*\[!code [^\]]*\]|\/\*\s*\[!code [^\]]*\]\s*\*\/)\s*$/;

// 확장자와 펜스의 언어 이름이 다른 것만 적습니다.
const fenceLanguageByExtension: Record<string, string> = {".mjs": "js", ".cjs": "js", ".mts": "ts", ".yml": "yaml"};

// reference는 규칙 파일에서 시작하는 상대 경로입니다. 메타가 없으면 meta는 빈 문자열입니다.
export interface Snippet {
	reference: string;
	filePath: string;
	meta: string;
}

export const fenceLanguageOf = (filePath: string): string => {
	const extension = path.extname(filePath).toLowerCase();

	return fenceLanguageByExtension[extension] ?? extension.slice(1);
};

export const toFenceBody = (source: string): string => {
	const lines = source
		.replace(/\r\n/g, "\n")
		.split("\n")
		.filter((line) => !regionLinePattern.test(line) && !notationOnlyLinePattern.test(line))
		.map((line) => line.replace(notationSuffixPattern, ""));

	while (lines.length > 0 && (lines.at(-1) ?? "").trim() === "") {
		lines.pop();
	}

	return lines.join("\n");
};

// Markdown 예제 안의 펜스에서 끊기지 않도록 안쪽 백틱보다 한 칸 길게 만듭니다.
export const toFenceMarker = (code: string): string => {
	const longest = Math.max(2, ...[...code.matchAll(/`{3,}/g)].map((match) => match[0].length));

	return "`".repeat(longest + 1);
};

export const inlineSnippets = (body: string, baseDir: string): {body: string; snippets: Snippet[]} => {
	const out: string[] = [];
	const snippets: Snippet[] = [];
	let inFence = false;

	for (const line of body.split("\n")) {
		if (line.startsWith("```")) {
			inFence = !inFence;
			out.push(line);
			continue;
		}

		const match = inFence ? null : snippetLinePattern.exec(line);
		if (match === null) {
			out.push(line);
			continue;
		}

		const [, reference = "", , meta = ""] = match;
		const filePath = path.resolve(baseDir, reference);
		let source: string;

		try {
			source = readFileSync(filePath, "utf8");
		} catch {
			throw new Error(`Snippet "${reference}" does not exist (resolved to ${filePath}).`);
		}

		snippets.push({reference, filePath, meta});

		const code = toFenceBody(source);
		const fence = toFenceMarker(code);

		out.push(`${fence}${fenceLanguageOf(filePath)}`, code, fence);
	}

	return {body: out.join("\n"), snippets};
};
