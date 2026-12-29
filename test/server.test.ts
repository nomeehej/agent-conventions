import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";

import {buildSkillPaths, isBuildableSkill} from "../src/config.js";
import {readSkillDocument} from "../src/parser.js";
import {generateSiteFiles} from "../src/site.js";
import {assertRemovedApparatusStaysGone, assertRouterProtocol, assertRouterShape, splitFrontmatter} from "./helpers/router-contract.js";

test("Server is discoverable with TypeScript as its only companion and the shared router protocol", async () => {
	assert.equal(await isBuildableSkill("server"), true);
	const skillPaths = buildSkillPaths("server");
	const document = await readSkillDocument(skillPaths);
	const source = await readFile(skillPaths.skillEntrypointPath, "utf8");
	const {body} = splitFrontmatter(source);

	assertRouterShape(source, "convention-server");
	assertRouterProtocol(body);
	assertRemovedApparatusStaysGone(body);
	assert.deepEqual(document.metadata.companions, [{skill: "typescript", mode: "required"}]);
});

test("Server renders under Coding with section links", async () => {
	const files = await generateSiteFiles();
	const overview = files.find((file) => file.path === "server.md");

	assert.ok(overview);
	assert.match(overview.content, /^group: Coding$/m);
	assert.match(overview.content, /server\/01-module\.md/);
	assert.match(overview.content, /server\/07-tooling\.md/);
});

test("Every server example names its path on the first line", async () => {
	const document = await readSkillDocument(buildSkillPaths("server"));
	const sources = await Promise.all(
		document.rules.flatMap((rule) =>
			[...rule.body.matchAll(/^<<< \.\.\/(examples\/\S+\.ts)$/gm)].map((match) =>
				readFile(new URL(`../skill/server/${match[1]}`, import.meta.url), "utf8"),
			),
		),
	);

	for (const source of sources) {
		assert.match(source, /^\/\/ (?:src|script)\/\S+\.ts\n/);
	}
});
