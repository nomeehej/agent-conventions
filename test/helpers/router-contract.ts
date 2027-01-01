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
