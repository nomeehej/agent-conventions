import assert from "node:assert/strict";
import {readdir, readFile} from "node:fs/promises";
import {test} from "node:test";

const rootUrl = new URL("../", import.meta.url);

// ----------------------------------------------------------------------------------------
// 말투를 검사하는 파일
//
//   문서
//      모든 줄을 봅니다.
//
//   metadata.json
//      모든 문자열 값을 봅니다.
//
//   코드
//      주석만 봅니다. 오류 문구와 테스트에 쓰는 문자열은 문서가 아닙니다.
//
//   생성물
//      content/public/convention과 content/dist는 규칙에서 만들어지므로 보지 않습니다.
// ----------------------------------------------------------------------------------------
const directories = ["skill", "content", "src", "script", "test", "hooks", ".githooks"];
const documentFile = /\.(?:md|markdown|txt)$/;
const codeFile = /\.(?:[cm]?[jt]sx?|css|sh|py|grit)$|^(?:hooks|\.githooks)\/[^.]+$/;
const metadataFile = /\/metadata\.json$/;
const generatedFile = /(?:^|\/)node_modules\/|^content\/(?:public\/convention|dist)\//;

// 문자열 안의 `//`를 주석으로 읽지 않도록 앞에 따옴표가 없거나 코드가 끝난 자리만 봅니다.
const lineComment = /(?:^[^"'`]*|[;,{}()[\]]\s+)(?<=^|\s)(?:\/\/|#)\s(.*)$/;
const blockComment = /\/\*+\s?(.*?)(?:\*\/|$)/;

// 코드 글자와 따옴표 안의 말은 다른 글을 옮긴 것이라 말투를 바꾸지 않습니다.
const quotedText = /`[^`]*`|"[^"]*"|“[^”]*”/g;
const sentenceEnd = /([가-힣]+)다(?=(\.)|[!?)\](|:]|\s+[|—]|\s*$)/g;

const isPolite = (stem: string) => {
	const beforeLast = stem.at(-2);
	const finalConsonant = beforeLast === undefined ? 0 : (beforeLast.charCodeAt(0) - 0xac00) % 28;

	// 17은 받침 ㅂ의 순서입니다. "합니다"는 통과하고 "아니다"는 걸립니다.
	return stem.endsWith("니") && finalConsonant === 17;
};

const findPlainEndings = (text: string) =>
	[...text.replace(quotedText, "").matchAll(sentenceEnd)]
		.filter(([, stem = "", period]) => {
			const isNoun = stem.endsWith("가나");
			const isParticle = period === undefined && /[마보]$/.test(stem);

			return !isPolite(stem) && !isNoun && !isParticle;
		})
		.map(([word]) => word);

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
			if (endings.length > 0) {
				offenders.push(`${path}:${index + 1}: ${endings.join(", ")}`);
			}
		}
	}

	assert.deepEqual(offenders, []);
});
