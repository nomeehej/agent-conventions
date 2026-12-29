import assert from "node:assert/strict";

// -----------------------------------------------------------------------------------------------------------------------------------------
// frontmatter와 본문의 분리
//
// @desc  문서를 frontmatter와 본문으로 나누어 반환하며, frontmatter가 없는 경우 빈 문자열을 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const splitFrontmatter = (source: string): {frontmatter: string; body: string} => ({
	frontmatter: source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "",
	body: source.replace(/^---\n[\s\S]*?\n---\n?/, ""),
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// router의 절 조회
//
// @desc     번호가 일치하는 절의 본문을 반환하며, 절이 없는 경우 테스트에 실패합니다.
// @caution  정규식의 `m`에서는 `$`가 줄마다 일치하므로, 문서의 끝을 `(?![\s\S])`로 찾아야 절 전체가 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const extractSection = (body: string, ordinal: number): string => {
	const section = new RegExp(`^## ${ordinal}\\. [^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(body);

	assert.notEqual(section, null, `router에 "## ${ordinal}." 절이 없다`);

	return section?.[1] ?? "";
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글이 포함된 문단의 조회
//
// @desc     글이 포함된 첫 문단이나 불릿을 한 줄로 이어 반환하며, 없는 경우 테스트에 실패합니다.
// @caution  문장으로 나누면 `<id>.md`의 마침표에서, 줄로 나누면 120칸에서 나뉜 줄에서 글이 끊어집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부정문의 판정
//
// @desc  문장에 부정이나 제외를 나타내는 말이 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isNegated = (sentence: string): boolean => /않습니다|않고|아닙니다|아니라|없습니다|말고|금지|제외/.test(sentence);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 필수 언급의 확인
//
// @desc        필요한 글이 모두 포함되어 있는지 확인하며, 빠진 글이 있는 경우 테스트에 실패합니다.
// @constraint  문단을 옮기거나 표로 바꾸어도 통과하도록, 글의 순서는 확인하지 않습니다.
// @constraint  정규식은 뜻이 같은 표현을 묶는 경우에만 사용하며, `/A[\s\S]*B/`처럼 순서를 정하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertMentions = (text: string, needles: ReadonlyArray<string | RegExp>, label: string): void => {
	const flat = text.replace(/\s+/g, " ");
	const missing = needles.filter((needle) => (typeof needle === "string" ? !flat.includes(needle) : !needle.test(flat)));

	assert.deepEqual(missing.map(String), [], `${label}: ${missing.map(String).join(" · ")} 누락`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// router에 적힌 라우팅 키의 설명
//
// routingKeyPolarity  `reviewWith`는 자동으로 적용하지 않는 키이므로, 부정문으로 설명해야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const routingKeyPolarity = [
	{key: "requiresSelected", negated: false},
	{key: "reviewWith", negated: true},
	{key: "completionGate", negated: false},
] as const;

// -----------------------------------------------------------------------------------------------------------------------------------------
// router의 절차 확인
//
// @desc        router의 절마다 필요한 파일의 이름과 부정문이 있는지 확인하며, 없는 경우 테스트에 실패합니다.
// @constraint  문구를 다듬어도 통과하도록, 절의 번호, 코드의 이름, 부정문인지만 확인합니다.
// @constraint  파일명에 번호가 없는 스킬도 있으므로, `NN-MM-`은 없어도 허용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRouterProtocol = (body: string): void => {
	assert.equal(isNegated(extractSection(body, 1)), true, "1절에 범위 확장 억제가 없다");

	const scan = extractSection(body, 2);

	assertMentions(scan, ["RULES_INDEX.md", "appliesWhen"], "2절");
	assert.equal(isNegated(blockContaining(scan, "match")), true, "2절에 조기 종료 금지가 없다");

	const apply = extractSection(body, 3);

	assertMentions(apply, ["contracts/<id>.md", /rules\/(?:NN-MM-)?<id>\.md/, "CRITICAL"], "3절");

	for (const {key, negated} of routingKeyPolarity) {
		assert.equal(isNegated(blockContaining(apply, key)), negated, `3절 \`${key}\` 극성이 뒤집혔다`);
	}

	assertMentions(extractSection(body, 4), ["1번부터"], "4절");

	const finish = extractSection(body, 5);

	assertMentions(finish, ["file/line"], "5절");
	assert.equal(isNegated(blockContaining(finish, "통과")), true, "5절에 도구 통과 부정이 없다");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 제거한 절차의 확인
//
// @desc  더 이상 사용하지 않는 절차의 이름이 router에 남아 있는 경우, 테스트에 실패합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRemovedApparatusStaysGone = (body: string): void => {
	for (const banned of [/digest|sha256/i, /exact partition|ordinal/i, /receipt/i, /convention-audit/, /Excluded groups|exclusion group/i]) {
		assert.doesNotMatch(body, banned);
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// router의 형식 확인
//
// @desc  router의 이름, 설명의 시작, 분량이 기준에 맞지 않는 경우, 테스트에 실패합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertRouterShape = (source: string, skillName: string): void => {
	const {frontmatter, body} = splitFrontmatter(source);
	const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

	assert.match(frontmatter, new RegExp(`^name: ${skillName}$`, "m"));
	assert.match(frontmatter, /^description: Use when /m);
	assert.doesNotMatch(frontmatter, /scan|read|load/i);
	assert.equal(wordCount < 400, true, `router has ${wordCount} words`);
	assert.equal(Buffer.byteLength(source, "utf8") < 5_000, true);
};
