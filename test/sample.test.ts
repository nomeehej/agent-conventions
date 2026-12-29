import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync, readdirSync} from "node:fs";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

import {generateSiteCopies, generateSiteFiles} from "../src/site.js";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sampleDir = path.join(repoDir, "skill", "blueprint", "sample");
const designDir = path.join(sampleDir, "docs", "design");
const checkScript = path.join(repoDir, "skill", "blueprint", "check.mjs");
const checkTimeoutMs = 30_000;
const designFiles = ["coupon-form.md", "coupon-list.md", "project.md"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 블록 밖의 줄 조회
//
// @desc  코드 블록과 코드 블록을 여닫는 줄을 제외한 줄을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const linesOutsideFences = (content: string): string[] => {
	let inFence = false;

	return content.split("\n").filter((line) => {
		if (line.startsWith("```")) {
			inFence = !inFence;

			return false;
		}

		return !inFence;
	});
};

const isSamplePage = (file: {path: string}): boolean => file.path.startsWith("blueprint/sample/");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본 설계서의 파일 조회
//
// @desc  견본 설계서 폴더에 있는 파일의 상대 경로를 반환하며, 숨김 파일은 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listDesignFiles = (): string[] =>
	readdirSync(designDir, {recursive: true, withFileTypes: true})
		.filter((entry) => entry.isFile() && !entry.name.startsWith("."))
		.map((entry) => path.relative(designDir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"));

test("the sample design folder holds the three Markdown documents and their figures only", () => {
	const docs = readdirSync(path.join(sampleDir, "docs")).filter((name) => !name.startsWith("."));

	assert.deepEqual(docs, ["design"]);
	assert.deepEqual(
		listDesignFiles()
			.filter((name) => !name.startsWith("img/"))
			.sort(),
		designFiles,
	);
});

test("the sample design documents pass the blueprint check script", () => {
	const result = spawnSync(process.execPath, [checkScript, designDir], {encoding: "utf8", timeout: checkTimeoutMs});

	assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
	assert.match(result.stdout, /^문제 0$/m);
});

test("every figure the documents name exists, and every figure is named", () => {
	const named = new Set(
		designFiles.flatMap((name) =>
			[...readFileSync(path.join(designDir, name), "utf8").matchAll(/!\[[^\]]+\]\((img\/[^)]+)\)/g)].map((match) => match[1] ?? ""),
		),
	);
	const figures = listDesignFiles().filter((name) => name.startsWith("img/"));

	assert.ok(named.size > 0, "expected figure references in the documents");
	assert.deepEqual([...named].sort(), figures.sort());
});

test("the site publishes the sample under Blueprint with its README as the entry page", async () => {
	const files = await generateSiteFiles();
	const byPath = new Map(files.map((file) => [file.path, file.content]));
	const entry = byPath.get("blueprint/sample/README.md") ?? "";

	assert.match(entry, /^---\nname: .+\nlabel: .+\ngroup: Tool\nparent: \.\.\/\.\.\/blueprint\norder: \d+\n---\n/);
	assert.match(byPath.get("blueprint.md") ?? "", /\]\(blueprint\/sample\/README\.md\)/);

	for (const sitePath of [
		"blueprint/sample/docs/design/project.md",
		"blueprint/sample/docs/design/coupon-list.md",
		"blueprint/sample/docs/design/coupon-form.md",
		"blueprint/sample/materials/README.md",
		"blueprint/sample/materials/openapi-coupons.md",
		"blueprint/sample/materials/capture-coupons.md",
	]) {
		assert.ok(byPath.has(sitePath), `${sitePath} is missing from the site files`);
	}

	assert.match(byPath.get("blueprint/sample/materials/openapi-coupons.md") ?? "", /^<<< \.\/openapi-coupons\.yaml$/m);
	assert.match(byPath.get("blueprint/sample/docs/design/coupon-list.md") ?? "", /^### Filter bar$/m);
	assert.doesNotMatch(byPath.get("blueprint/sample/docs/design/coupon-list.md") ?? "", /^# /m, "the site shows the name as the title");
	assert.match(entry, /\]\(docs\/design\/project\.md\)/);
});

test("the site copies sample figures and spec files byte for byte", async () => {
	const copies = await generateSiteCopies();
	const byPath = new Map(copies.map((copy) => [copy.path, copy.sourcePath]));
	const figure = byPath.get("blueprint/sample/docs/design/img/coupon-list/figma-table.png");

	assert.ok(figure, "figma-table.png is not copied");
	assert.equal(readFileSync(figure).subarray(1, 4).toString("latin1"), "PNG");

	for (const sitePath of [
		"blueprint/sample/materials/10-01 쿠폰 목록.svg",
		"blueprint/sample/materials/openapi-coupons.yaml",
		"blueprint/sample/materials/capture-coupons.json",
	]) {
		assert.ok(byPath.has(sitePath), `${sitePath} is not copied`);
	}

	assert.equal(
		copies.some((copy) => path.posix.basename(copy.path).startsWith(".")),
		false,
		"dotfiles must not be copied",
	);
});

test("no sample page links to an unpublished spec or capture file, and the materials README links the spec page", async () => {
	const pages = (await generateSiteFiles()).filter(isSamplePage);

	for (const page of pages) {
		for (const line of linesOutsideFences(page.content)) {
			assert.equal(
				/\]\((?!\w+:)[^)\s]+\.(?:yaml|json)(?:#[^)\s]*)?\)/.test(line),
				false,
				`${page.path}: link to an unpublished file: ${line}`,
			);
		}
	}

	const materials = pages.find((page) => page.path === "blueprint/sample/materials/README.md");

	assert.match(materials?.content ?? "", /\]\(openapi-coupons\.md\)/);
	assert.match(materials?.content ?? "", /\]\(capture-coupons\.md\)/);
});

test("every sample page's parent resolves to a generated page", async () => {
	const files = await generateSiteFiles();
	const paths = new Set(files.map((file) => file.path));
	const pages = files.filter(isSamplePage);

	assert.ok(pages.length > 5, "expected the sample pages");

	for (const page of pages) {
		const parent = /^parent: (.+)$/m.exec(page.content.split("\n---\n")[0] ?? "")?.[1] ?? "";
		const resolved = `${path.posix.join(path.posix.dirname(page.path), parent)}.md`;

		assert.ok(paths.has(resolved), `${page.path}: parent ${parent} does not resolve to a generated page (${resolved})`);
	}
});
