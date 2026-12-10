import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync, readdirSync} from "node:fs";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

import {generateSiteCopies, generateSiteFiles} from "../src/site.js";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sampleDir = path.join(repoDir, "skill", "blueprint", "sample");
const checkExampleDir = path.join(repoDir, "skill", "blueprint", "examples", "verify-run-the-checks-before-handing-over");
const checkTimeoutMs = 30_000;

// ----------------------------------------------------------------------------------------
// 설계 문서 검사 스크립트의 위치
//
// 규칙 ID 폴더의 `*-correct.mjs` 가운데 `docs/design`을 읽는 파일이다. 예제 번호가 바뀌어도
// 찾는다.
// ----------------------------------------------------------------------------------------
const findCheckScript = (): string => {
	const candidates = readdirSync(checkExampleDir)
		.filter((name) => name.endsWith("-correct.mjs"))
		.filter((name) => readFileSync(path.join(checkExampleDir, name), "utf8").includes('const root = "docs/design"'));

	assert.equal(candidates.length, 1, `expected one design-docs check script in ${checkExampleDir}`);

	return path.join(checkExampleDir, candidates[0] ?? "");
};

// ----------------------------------------------------------------------------------------
// 코드 블록 밖의 줄
//
// 링크 검사에서 코드 블록 안의 예시는 뺀다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 견본 설계 문서에 blueprint 검사 명령을 돌린다
//
// 검사 스크립트가 `docs/design`을 현재 폴더 기준으로 읽으므로 견본 폴더에서 실행한다.
// ----------------------------------------------------------------------------------------
test("the blueprint sample design docs pass the blueprint check script", {timeout: checkTimeoutMs * 2}, () => {
	const result = spawnSync(process.execPath, [findCheckScript()], {cwd: sampleDir, encoding: "utf8", timeout: checkTimeoutMs});

	assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
	assert.match(result.stdout, /검사 통과/);
});

test("the site publishes the sample under Blueprint with its README as the entry page", async () => {
	const files = await generateSiteFiles();
	const byPath = new Map(files.map((file) => [file.path, file.content]));
	const entry = byPath.get("blueprint/sample/README.md") ?? "";

	assert.match(entry, /^---\nname: .+\nlabel: .+\ngroup: Tool\nparent: \.\.\/\.\.\/blueprint\norder: \d+\n---\n/);
	assert.match(byPath.get("blueprint.md") ?? "", /\]\(blueprint\/sample\/README\.md\)/);

	for (const sitePath of [
		"blueprint/sample/docs/design/README.md",
		"blueprint/sample/docs/design/screen/coupon-list.md",
		"blueprint/sample/materials/README.md",
		"blueprint/sample/materials/openapi-coupons.md",
		"blueprint/sample/materials/capture-coupons.md",
	]) {
		assert.ok(byPath.has(sitePath), `${sitePath} is missing from the site files`);
	}

	assert.match(byPath.get("blueprint/sample/materials/openapi-coupons.md") ?? "", /^<<< \.\/openapi-coupons\.yaml$/m);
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

	assert.ok(pages.length > 10, "expected the sample pages");

	for (const page of pages) {
		const parent = /^parent: (.+)$/m.exec(page.content.split("\n---\n")[0] ?? "")?.[1] ?? "";
		const resolved = `${path.posix.join(path.posix.dirname(page.path), parent)}.md`;

		assert.ok(paths.has(resolved), `${page.path}: parent ${parent} does not resolve to a generated page (${resolved})`);
	}
});
