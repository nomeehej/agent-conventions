import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

import Slugger from "github-slugger";

import {generateSiteCopies, generateSiteFiles} from "../src/site.js";
import type {SiteFile} from "../src/site.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 사이트 테스트의 기준
//
// inlineCode  코드 스팬입니다. 예로 적은 링크를 확인하지 않도록, 링크를 찾기 전에 제거합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const expectedRuleCount = 313;
const expectedSectionCount = 77;
const expectedSkillCount = 9;
const inlineCode = /(`+)(?!`).+?(?<!`)\1(?!`)/g;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 페이지의 frontmatter 조회
//
// @desc  키에 해당하는 값을 반환하며, 키가 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFrontmatter = (file: SiteFile, key: string): string | undefined => {
	const match = new RegExp(`^${key}: (.+)$`, "m").exec(file.content.split("\n---\n")[0] ?? "");
	if (!match) return undefined;

	const raw = match[1] ?? "";

	return raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 페이지의 앵커 조회
//
// @desc        제목의 앵커와 견본 문서의 `id`, `name`을 반환하며, 코드 블록 안의 글은 제외합니다.
// @constraint  for-humanity와 같도록, 중복된 제목의 앵커에는 `-1`, `-2`를 차례로 붙입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const collectAnchors = (file: SiteFile): Set<string> => {
	const slugger = new Slugger();
	const anchors = new Set<string>();
	let inFence = false;

	for (const line of file.content.split("\n")) {
		if (line.startsWith("```")) {
			inFence = !inFence;
			continue;
		}

		const heading = inFence ? null : /^#{1,6} (.+)$/.exec(line);

		if (!inFence) {
			for (const [, id] of line.matchAll(/\s(?:id|name)="([^"]+)"/g)) {
				anchors.add(id ?? "");
			}
		}

		if (heading) anchors.add(slugger.slug((heading[1] ?? "").replace(/`/g, "")));
	}

	return anchors;
};

const isSampleFile = (file: SiteFile): boolean => file.path.startsWith("blueprint/sample/");
const isSectionPage = (file: SiteFile): boolean => file.path.includes("/") && file.path.endsWith(".md") && !isSampleFile(file);
const isExampleCopy = (file: SiteFile): boolean => file.path.startsWith("examples/");
const isOverviewPage = (file: SiteFile): boolean => !file.path.includes("/") && file.path.endsWith(".md");

test("generateSiteFiles emits one overview per skill and one page per section, nothing else", async () => {
	const files = await generateSiteFiles();

	assert.equal(
		files.some((file) => !file.path.endsWith(".md") && !isExampleCopy(file)),
		false,
		"only Markdown pages and example copies are generated",
	);
	assert.ok(files.filter(isExampleCopy).length > expectedRuleCount * 2, "example copies missing");
	assert.equal(files.filter(isOverviewPage).length, expectedSkillCount);
	assert.equal(files.filter(isSectionPage).length, expectedSectionCount);
	assert.equal(new Set(files.map((file) => file.path)).size, files.length, "paths must be unique");
});

test("every section page sits under its skill overview in the same navigation group", async () => {
	const files = await generateSiteFiles();
	const overviewByPath = new Map(files.filter(isOverviewPage).map((file) => [file.path, file]));

	for (const file of files.filter(isSectionPage)) {
		const skillName = file.path.split("/")[0] ?? "";
		const overview = overviewByPath.get(`${skillName}.md`);

		assert.ok(overview, `${file.path} has no overview page ${skillName}.md`);
		assert.equal(readFrontmatter(file, "parent"), `../${skillName}`);
		assert.equal(readFrontmatter(file, "group"), readFrontmatter(overview, "group"));
		assert.match(readFrontmatter(file, "name") ?? "", /^\d+\. /, `${file.path} name must start with the section number`);
		assert.match(readFrontmatter(file, "order") ?? "", /^\d+$/);
	}
});

test("every rule renders once as a numbered heading, and the overview tables list all of them with a summary", async () => {
	const files = await generateSiteFiles();
	const headings = files
		.filter(isSectionPage)
		.flatMap((file) => [...file.content.matchAll(/^## (\d+\.\d+) .+$/gm)].map((match) => `${file.path}#${match[1]}`));
	const tableRows = files
		.filter(isOverviewPage)
		.reduce((total, file) => total + [...file.content.matchAll(/^\| \[\d+\.\d+ .+\]\(.+\) \| \S.* \|$/gm)].length, 0);

	assert.equal(headings.length, expectedRuleCount);
	assert.equal(new Set(headings).size, expectedRuleCount, "rule numbers must be unique within a skill");
	assert.equal(tableRows, expectedRuleCount);
});

test("a section without rules keeps its heading and links to the skill that has the rules", async () => {
	const files = await generateSiteFiles();

	for (const [page, heading] of [
		["typescript.md", "### 6. 주석"],
		["react.md", "### 12. 주석"],
		["css.md", "### 8. 주석"],
	] as const) {
		const overview = files.find((file) => file.path === page);

		assert.ok(overview, page);
		assert.ok(overview.content.includes(`${heading}\n\n주석의 규칙은 [Comment](comment.md)에 있습니다.\n`), page);
	}
});

test("pages carry no agent routing metadata", async () => {
	const files = await generateSiteFiles();

	for (const file of files) {
		for (const marker of ["**Impact:", "언제 적용할까요", "**Rule:**", "CRITICAL", "`rules/*.md`", "**Incorrect", "**Correct"]) {
			assert.equal(file.content.includes(marker), false, `${file.path} still carries ${marker}`);
		}
	}
});

test("every relative link resolves to a generated page and an existing heading anchor", async () => {
	const files = await generateSiteFiles();
	const copyPaths = new Set((await generateSiteCopies()).map((copy) => copy.path));
	const anchorsByPath = new Map(files.filter((file) => file.path.endsWith(".md")).map((file) => [file.path, collectAnchors(file)]));
	let linkCount = 0;

	for (const file of files.filter((candidate) => candidate.path.endsWith(".md"))) {
		let inFence = false;

		for (const line of file.content.split("\n")) {
			if (line.startsWith("```")) inFence = !inFence;

			if (inFence) continue;

			const prose = line.replace(inlineCode, "");

			for (const [, target] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
				if (/^[a-z]+:/.test(target ?? "")) continue;

				const [targetPath = "", anchor] = (target ?? "").split("#");
				const resolvedPath = targetPath === "" ? file.path : path.posix.join(path.posix.dirname(file.path), targetPath);
				const anchors = anchorsByPath.get(resolvedPath);

				linkCount += 1;

				if (!anchors && isSampleFile(file)) {
					assert.ok(copyPaths.has(resolvedPath), `${file.path}: link target ${target} is not a copied file`);
					continue;
				}

				assert.ok(anchors, `${file.path}: link target ${target} is not a generated page`);

				if (anchor !== undefined) assert.ok(anchors.has(anchor), `${file.path}: anchor #${anchor} does not exist in ${resolvedPath}`);
			}
		}
	}

	assert.ok(linkCount > expectedRuleCount * 2, `expected overview rows plus prose references, found ${linkCount} links`);
});

test("rule references read as numbered rules in prose and as titled items under 함께 보기", async () => {
	const files = await generateSiteFiles();
	const sectionPages = files.filter(isSectionPage);
	const proseLinks = sectionPages.reduce(
		(total, file) => total + [...file.content.matchAll(/\[(?:[A-Za-z]+ )?규칙 \d+\.\d+\]\(/g)].length,
		0,
	);
	const relatedItems = sectionPages.flatMap((file) =>
		file.content
			.split("**함께 보기**")
			.slice(1)
			.flatMap((block) => (block.split("\n\n")[1] ?? "").split("\n").filter((line) => line.startsWith("- "))),
	);

	assert.ok(proseLinks > 0, "expected numbered rule links in prose");
	assert.ok(relatedItems.length > 0, "expected related rule items");

	for (const item of relatedItems) {
		assert.match(item, /^- \[(?:[A-Za-z]+ )?\d+\.\d+ .+\]\((?:\.\.\/|#|[a-z0-9])/, `related item must link a titled rule: ${item}`);
	}

	assert.equal(
		sectionPages.some((file) => /\[`[a-z/-]+`\]\(/.test(file.content)),
		false,
		"no raw rule IDs as link text",
	);
});

test("examples render as a sentence above a toned, numbered snippet whose copy exists and carries line marks", async () => {
	const files = await generateSiteFiles();
	const pages = files.filter(isSectionPage);
	const copyByPath = new Map(files.filter(isExampleCopy).map((file) => [file.path, file]));
	let snippets = 0;
	let errorMarks = 0;
	let addMarks = 0;
	let titled = 0;

	for (const file of pages) {
		const lines = file.content.split("\n");

		lines.forEach((line, index) => {
			if (line.startsWith("```")) assert.match(line, /^```(?:[a-z]+)?$/, `${file.path}: prose fences carry no meta: ${line}`);

			if (!line.startsWith("<<< ")) return;

			snippets += 1;

			const match =
				/^<<< (\.\.\/examples\/[a-z]+\/[a-z0-9-]+\/\d{2}-(?:incorrect|correct)(?:-\d+)?(?:\.[a-z]+)+) (bad|good) line-numbers(?: \[([^\]]+)\])?$/.exec(
					line,
				);

			assert.ok(match, `${file.path}: snippet line shape: ${line}`);

			const copyPath = path.posix.normalize(path.posix.join(path.posix.dirname(file.path), match[1] ?? ""));
			const copy = copyByPath.get(copyPath);

			assert.ok(copy, `${file.path}: snippet target ${copyPath} is not generated`);
			assert.equal((match[1] ?? "").includes("incorrect"), match[2] === "bad", `${file.path}: tone must follow the example kind`);
			errorMarks += copy.content.split("[!code error]").length - 1;
			addMarks += copy.content.split("[!code ++]").length - 1;

			if (match[3] !== undefined) {
				titled += 1;
				assert.equal(copy.content.includes(match[3]), false, `${copyPath}: the path comment moved into the title must leave the copy`);
			}

			const above = lines[index - 2] ?? "";

			assert.equal(/^\*\*(?:Incorrect|Correct)/.test(above), false, `${file.path}: labels must not reach the page`);
		});
	}

	assert.ok(snippets > expectedRuleCount * 2, `expected a snippet per example block, found ${snippets}`);
	assert.ok(errorMarks > 0 && addMarks > 0, `expected seeded line marks in the copies, found ${errorMarks} error and ${addMarks} add`);
	assert.ok(titled > expectedRuleCount, `expected path comments to become titles, found ${titled}`);
});

test("generateSiteFiles is deterministic", async () => {
	const [first, second] = await Promise.all([generateSiteFiles(), generateSiteFiles()]);

	assert.deepEqual(first, second);
});
