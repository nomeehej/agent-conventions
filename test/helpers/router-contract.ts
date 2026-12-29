import assert from "node:assert/strict";

export const splitFrontmatter = (source: string): {frontmatter: string; body: string} => ({
	frontmatter: source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "",
	body: source.replace(/^---\n[\s\S]*?\n---\n?/, ""),
});

export const extractSection = (body: string, ordinal: number): string => {
	// `m` 아래의 `$`는 줄 끝마다 걸리므로 문서 끝은 `(?![\s\S])`로 잡아야 절 전체가 담깁니다.
	const section = new RegExp(`^## ${ordinal}\\. [^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(body);

	assert.notEqual(section, null, `router에 "## ${ordinal}." 절이 없다`);

	return section?.[1] ?? "";
};

// 문장으로 자르면 `<id>.md`의 마침표에, 줄로 자르면 120칸에서 접힌 줄에 걸립니다.
// 그래서 문단이나 불릿 하나를 통째로 봅니다.
export const blockContaining = (text: string, needle: string): string => {
	const blocks: string[] = [];

	for (const line of text.split("\n")) {
		const startsBlock = blocks.length === 0 || line.trim() === "" || /^\s*[-*]\s/.test(line);
		if (startsBlock) {
			blocks.push(line);
			continue;
		}

		blocks[blocks.length - 1] += ` ${line}`;
	}

	const block = blocks.find((candidate) => candidate.includes(needle));

	assert.notEqual(block, undefined, `"${needle}" 언급이 없다`);

	return (block ?? "").replace(/\s+/g, " ").trim();
};

export const isNegated = (sentence: string): boolean => /않습니다|않고|아닙니다|아니라|없습니다|말고|금지|제외/.test(sentence);

// 문단을 옮기거나 표로 바꿔도 통과하도록 순서는 보지 않습니다.
// 정규식도 `/A[\s\S]*B/`처럼 순서를 정하지 않고 같은 뜻의 표현을 묶을 때만 씁니다.
export const assertMentions = (text: string, needles: ReadonlyArray<string | RegExp>, label: string): void => {
	const flat = text.replace(/\s+/g, " ");
	const missing = needles.filter((needle) => (typeof needle === "string" ? !flat.includes(needle) : !needle.test(flat)));

	assert.deepEqual(missing.map(String), [], `${label}: ${missing.map(String).join(" · ")} 누락`);
};

// reviewWith는 자동으로 적용하지 않고 다시 판단하라는 뜻이라 부정문이어야 합니다.
const routingKeyPolarity = [
	{key: "requiresSelected", negated: false},
	{key: "reviewWith", negated: true},
	{key: "completionGate", negated: false},
] as const;

// 문구를 다듬어도 통과하도록 절 번호, 코드 이름, 부정문인지만 봅니다.
export const assertRouterProtocol = (body: string): void => {
	assert.equal(isNegated(extractSection(body, 1)), true, "1절에 범위 확장 억제가 없다");

	const scan = extractSection(body, 2);

	assertMentions(scan, ["RULES_INDEX.md", "appliesWhen"], "2절");
	assert.equal(isNegated(blockContaining(scan, "match")), true, "2절에 조기 종료 금지가 없다");

	const apply = extractSection(body, 3);

	// 파일명에 번호가 없는 skill도 있어 `NN-MM-`은 있어도 되고 없어도 됩니다.
	assertMentions(apply, ["contracts/<id>.md", /rules\/(?:NN-MM-)?<id>\.md/, "CRITICAL"], "3절");

	for (const {key, negated} of routingKeyPolarity) {
		assert.equal(isNegated(blockContaining(apply, key)), negated, `3절 \`${key}\` 극성이 뒤집혔다`);
	}

	assertMentions(extractSection(body, 4), ["1번부터"], "4절");

	const finish = extractSection(body, 5);

	assertMentions(finish, ["file/line"], "5절");
	assert.equal(isNegated(blockContaining(finish, "통과")), true, "5절에 도구 통과 부정이 없다");
};

export const assertRemovedApparatusStaysGone = (body: string): void => {
	for (const banned of [/digest|sha256/i, /exact partition|ordinal/i, /receipt/i, /convention-audit/, /Excluded groups|exclusion group/i]) {
		assert.doesNotMatch(body, banned);
	}
};

export const assertRouterShape = (source: string, skillName: string): void => {
	const {frontmatter, body} = splitFrontmatter(source);
	const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

	assert.match(frontmatter, new RegExp(`^name: ${skillName}$`, "m"));
	assert.match(frontmatter, /^description: Use when /m);
	assert.doesNotMatch(frontmatter, /scan|read|load/i);
	assert.equal(wordCount < 400, true, `router has ${wordCount} words`);
	assert.equal(Buffer.byteLength(source, "utf8") < 5_000, true);
};
