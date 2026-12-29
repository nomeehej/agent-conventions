import assert from "node:assert/strict";
import {readdir, readFile} from "node:fs/promises";
import {test} from "node:test";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 말투를 확인하는 기준
//
// codeFile              오류 문구와 테스트의 문자열은 문서가 아니므로, 주석만 확인하는 파일입니다.
// lineComment           문자열 안의 `//`를 제외하도록, 앞에 따옴표가 없거나 코드가 끝난 위치에서만 찾습니다.
// quotedText            코드와 따옴표 안의 글은 다른 글을 옮긴 것이므로, 말투를 확인하지 않습니다.
// politeFinalConsonant  받침 ㅂ의 번호입니다. "합니다"는 허용하며, "아니다"는 위반으로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const rootUrl = new URL("../", import.meta.url);
const directories = ["skill", "content", "src", "script", "test", "hooks", ".githooks"];
const documentFile = /\.(?:md|markdown|txt)$/;
const codeFile = /\.(?:[cm]?[jt]sx?|css|sh|py|grit)$|^(?:hooks|\.githooks)\/[^.]+$/;
const metadataFile = /\/metadata\.json$/;
const generatedFile = /(?:^|\/)node_modules\/|^content\/(?:public\/convention|dist)\//;
const lineComment = /(?:^[^"'`]*|[;,{}()[\]]\s+)(?<=^|\s)(?:\/\/|#)\s(.*)$/;
const blockComment = /\/\*+\s?(.*?)(?:\*\/|$)/;
const quotedText = /`[^`]*`|"[^"]*"|“[^”]*”/g;
const sentenceEnd = /([가-힣]+)다(?=(\.)|[!?)\](|:]|\s+[|—]|\s*$)/g;
const politeFinalConsonant = 17;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 합쇼체의 판정
//
// @desc     `다`의 앞부분이 받침 ㅂ과 `니`로 끝나는 경우, 참을 반환합니다.
// @example  ("합니") → true
// @example  ("아니") → false
// -----------------------------------------------------------------------------------------------------------------------------------------
const isPolite = (stem: string) => {
	const beforeLast = stem.at(-2);
	const finalConsonant = beforeLast === undefined ? 0 : (beforeLast.charCodeAt(0) - 0xac00) % 28;

	return stem.endsWith("니") && finalConsonant === politeFinalConsonant;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 합쇼체가 아닌 끝맺음의 조회
//
// @desc  글에서 `다`로 끝나는 평서문의 끝 낱말을 반환하며, 합쇼체, `가나다`, 조사인 `마다`와 `보다`는 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findPlainEndings = (text: string) =>
	[...text.replace(quotedText, "").matchAll(sentenceEnd)]
		.filter(([, stem = "", period]) => {
			const isNoun = stem.endsWith("가나");
			const isParticle = period === undefined && /[마보]$/.test(stem);

			return !isPolite(stem) && !isNoun && !isParticle;
		})
		.map(([word]) => word);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 말투를 확인할 파일의 조회
//
// @desc  정해진 폴더와 저장소의 루트에 있는 파일의 경로를 반환하며, 생성된 파일은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectFiles = async () => {
	const nested = await Promise.all(
		directories.map(async (directory) => {
			const paths = await readdir(new URL(`${directory}/`, rootUrl), {recursive: true});

			return paths.map((path) => `${directory}/${path}`);
		}),
	);
	const root = await readdir(rootUrl);

	return [...nested.flat(), ...root].filter((path) => !generatedFile.test(path));
};

const readComment = (line: string) => line.match(blockComment)?.[1] ?? line.match(lineComment)?.[1] ?? "";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 말투를 확인할 글의 조회
//
// @desc  파일의 종류에 따라 줄마다 확인할 글을 반환하며, 코드인 경우 주석만 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readTexts = (path: string, source: string) => {
	const lines = source.split("\n");

	if (metadataFile.test(path)) return lines.map((line) => line.replaceAll('"', " "));

	return documentFile.test(path) ? lines : lines.map(readComment);
};

test("the tone check separates 합쇼체 from plain endings", () => {
	assert.deepEqual(findPlainEndings("주석을 적습니다. 값이 아닙니다."), []);
	assert.deepEqual(findPlainEndings("줄마다 읽고 앞 줄보다"), []);
	assert.deepEqual(findPlainEndings("`~한다`와 “적는다.”는 옮긴 말입니다."), []);
	assert.deepEqual(findPlainEndings("주석을 적는다. 값이 아니다."), ["적는다", "아니다"]);
	assert.deepEqual(findPlainEndings("| 한국어 | 한 줄로 쓴다 |"), ["쓴다"]);
});

test("Korean documents and code comments end their sentences in 합쇼체", async () => {
	const files = await collectFiles();
	const targets = [documentFile, metadataFile, codeFile].flatMap((pattern) => {
		const paths = files.filter((path) => pattern.test(path));
		assert.ok(paths.length > 0, `${pattern} matches no file`);

		return paths;
	});

	const offenders: string[] = [];
	for (const path of targets) {
		const texts = readTexts(path, await readFile(new URL(path, rootUrl), "utf8"));

		for (const [index, text] of texts.entries()) {
			const endings = findPlainEndings(text);

			if (endings.length > 0) offenders.push(`${path}:${index + 1}: ${endings.join(", ")}`);
		}
	}

	assert.deepEqual(offenders, []);
});
