import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {existsSync, readFileSync, readdirSync} from "node:fs";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sampleDir = path.join(repoDir, "skill", "blueprint", "sample");
const designDir = path.join(sampleDir, "docs", "design");
const checkScript = path.join(repoDir, "skill", "blueprint", "check.mjs");
const checkTimeoutMs = 30_000;
const designFiles = ["coupon-form.md", "coupon-list.md", "project.md"];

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

test("every relative link of the sample README and materials goes to a file", () => {
	const pages = ["README.md", "materials/README.md"].map((name) => path.join(sampleDir, name));
	const targets = pages.flatMap((page) =>
		[...readFileSync(page, "utf8").matchAll(/\]\(<?(?!\w+:|#)([^)#<>]+)/g)].map((match) =>
			path.resolve(path.dirname(page), decodeURIComponent(match[1] ?? "")),
		),
	);

	assert.ok(targets.length > 0, "expected relative links in the sample pages");
	assert.deepEqual(
		targets.filter((target) => !existsSync(target)),
		[],
	);
});
