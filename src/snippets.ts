import {readFileSync} from "node:fs";
import path from "node:path";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 파일의 형식
//
// snippetLinePattern        예제를 불러오는 `<<< ./path.ext#region 메타` 줄입니다.
// regionLinePattern         파일의 일부를 표시하는 `#region`과 `#endregion` 줄입니다.
// notationOnlyLinePattern   줄 표기만 있는 줄입니다. 에이전트가 읽는 생성물에서는 줄 전체를 삭제합니다.
// notationSuffixPattern     코드 뒤에 있는 줄 표기입니다. 에이전트가 읽는 생성물에서는 표기만 삭제합니다.
// fenceLanguageByExtension  코드 펜스의 언어가 확장자와 다른 경우만 포함합니다.
//
// @constraint  snippetLinePattern은 for-humanity의 `<<<` 문법과 일치해야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const snippetLinePattern = /^<<<\s+(\S+?)(?:#([\w-]+))?(?:\s+(.+?))?\s*$/;
const regionLinePattern = /^\s*\S*\s*#(?:end)?region\s+[\w-]+/;
const notationOnlyLinePattern = /^\s*\{?\s*(?:\/\/|#|\/\*|<!--)\s*\[!code [^\]]*\]\s*(?:\*\/|-->)?\s*\}?\s*$/;
const notationSuffixPattern = /\s*(?:(?:\/\/|#)\s*\[!code [^\]]*\]|\/\*\s*\[!code [^\]]*\]\s*\*\/)\s*$/;
const fenceLanguageByExtension: Record<string, string> = {".mjs": "js", ".cjs": "js", ".mts": "ts", ".yml": "yaml"};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙이 불러온 예제 파일
//
// reference  규칙 파일을 기준으로 하는 상대 경로입니다.
// filePath   예제 파일의 절대 경로입니다.
// meta       `<<<` 줄의 끝에 적힌 표시입니다. 없는 경우, 빈 문자열입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface Snippet {
	reference: string;
	filePath: string;
	meta: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 펜스의 언어 조회
//
// @desc     파일의 확장자에 따라 코드 펜스에 적을 언어를 반환합니다.
// @example  ("config.yml") → "yaml"
// -----------------------------------------------------------------------------------------------------------------------------------------
export const fenceLanguageOf = (filePath: string): string => {
	const extension = path.extname(filePath).toLowerCase();

	return fenceLanguageByExtension[extension] ?? extension.slice(1);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 코드의 정리
//
// @desc  영역 표시, 줄 표기, 끝의 빈 줄을 제거한 코드를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 펜스의 생성
//
// @desc  코드에 포함된 펜스에서 끊기지 않도록, 코드에서 가장 긴 백틱보다 하나 더 긴 펜스를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toFenceMarker = (code: string): string => {
	const longest = Math.max(2, ...[...code.matchAll(/`{3,}/g)].map((match) => match[0].length));

	return "`".repeat(longest + 1);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 파일의 삽입
//
// @desc  코드 펜스 밖의 `<<<` 줄을 예제의 코드 펜스로 바꾸며, 바꾼 본문과 불러온 예제의 목록을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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
