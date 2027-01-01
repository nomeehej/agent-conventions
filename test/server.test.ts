import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";

import {buildSkillPaths} from "../src/config.js";
import {readSkillRuleFileNames} from "../src/parser.js";
import {listRuleExampleFiles} from "../src/rule-examples.js";

test("Every server example names its path on the first line", async () => {
	const skillPaths = buildSkillPaths("server");
	const fileNames = await readSkillRuleFileNames(skillPaths);
	const sources = await Promise.all(fileNames.map((fileName) => readFile(`${skillPaths.rulesDir}/${fileName}`, "utf8")));
	const examples = sources.flatMap((source, index) => listRuleExampleFiles(source, fileNames[index] ?? ""));
	const typescriptExamples = examples.filter((example) => example.filePath.endsWith(".ts"));

	assert.ok(typescriptExamples.length > 0);
	for (const example of typescriptExamples) {
		assert.match(example.code, /^\/\/ (?:src|script)\/\S+\.ts\n/, `${example.filePath} at line ${example.line}`);
	}
});
