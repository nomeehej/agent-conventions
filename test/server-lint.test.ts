import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdir, mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";

import {buildSkillPaths, packagePaths} from "../src/config.js";
import {readSkillRuleFileNames} from "../src/parser.js";
import {listRuleExampleFiles} from "../src/rule-examples.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바깥 database 플러그인의 입력
//
// reported_lines  한 줄이 파일 하나인 잘못된 코드입니다. 플러그인은 줄마다 한 번 보고합니다.
// silent_lines    한 줄이 파일 하나인 허용된 코드입니다.
// report_line     Biome의 `github` 형식에서 보고 하나의 파일 이름과 줄 번호를 찾습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const reported_lines: Record<string, string> = {
	first_argument: "database.transaction(async (transaction) => findOrder(database, id));",
	settings: "database.transaction(async (transaction) => findOrder(database, id), {isolationLevel: 'serializable'});",
	method: "database.transaction(async (transaction) => database.select());",
	method_chain: "database.transaction(async (transaction) => database.select().from(orderTable), settings);",
	property: "database.transaction(async (transaction) => database.query.orderTable.findMany());",
	optional_method: "database.transaction(async (transaction) => database?.select());",
	typed_callback: "database.transaction(async (transaction: Transaction): Promise<void> => database.select());",
	bare_parameter: "database.transaction(async transaction => database.select());",
	function_callback: "database.transaction(async function (transaction) { return database.select(); });",
	type_argument: "database.transaction<number>(async (transaction) => database.$count(orderTable));",
	typed_call: "database.transaction(async (transaction) => findOrder<Order>(database, id));",
	member_database: "params.database.transaction(async (transaction) => params.database.select());",
	nested: "database.transaction(async (transaction) => transaction.transaction(async (inner) => database.select()));",
	inner_shadow: "database.transaction(async (transaction) => { ids.map((database) => database); await database.select(); });",
	optional_call: "database.transaction(async (transaction) => findOrder?.(database, id));",
	constructed: "database.transaction(async (transaction) => new OrderLoader(database));",
	optional_opener: "database?.transaction(async (transaction) => findOrder(database, id));",
	typed_parameter: "database.transaction(async (transaction, save: (database: Database) => void) => database.select());",
	typed_helper:
		"database.transaction(async (transaction) => { const run = async (store: {save(database: Database): void}) => database.select(); });",
};
const silent_lines: Record<string, string> = {
	shadowed: "database.transaction(async (database) => database.select());",
	shadowed_argument: "database.transaction(async (database) => findOrder(database, id), settings);",
	shadowed_typed: "database.transaction(async (database: Transaction) => database.select());",
	shadowed_bare: "database.transaction(async database => database.select());",
	shadowed_function: "database.transaction(async function (database) { return database.select(); });",
	shadowed_inner: "database.transaction(async (transaction) => shards.map((database) => database.select()));",
	outside:
		"await database.select(); await findOrder(database, id); await database.transaction(async (transaction) => lockOrder(transaction, id));",
	settings_value: "database.transaction(async (transaction) => transaction.select(), database.settings);",
	other_object: "database.transaction(async (transaction) => findOrder(transaction.database, params.database));",
	type_position: "database.transaction(async (transaction) => { type Row = typeof database.select; });",
	shadowed_declaration: "database.transaction(async (transaction) => { function load(database: Database) { return database.select(); } });",
	shadowed_method: "database.transaction(async (transaction) => ({load(database: Database) { return database.select(); }}));",
	shadowed_class: "database.transaction(async (transaction) => class { load(database: Database) { return database.select(); } });",
};
const report_line = /^::error title=plugin,file=([^,]+),line=(\d+),/;

const lintWithPlugin = async (files: Record<string, string>): Promise<string[]> => {
	const skillPaths = buildSkillPaths("server");
	const ruleNames = await readSkillRuleFileNames(skillPaths);
	const toolingName = ruleNames.find((name) => name.startsWith("07-01-")) ?? "";
	const tooling = await readFile(path.join(skillPaths.rulesDir, toolingName), "utf8");
	const plugin = listRuleExampleFiles(tooling, toolingName).find(
		(example) => example.filePath.endsWith(".grit") && example.code.includes(".transaction<"),
	);
	assert.ok(plugin);

	const root = await mkdtemp(path.join(tmpdir(), "server-lint-"));

	try {
		await writeFile(path.join(root, "plugin.grit"), plugin.code);
		await writeFile(
			path.join(root, "biome.json"),
			JSON.stringify({root: true, linter: {rules: {recommended: false}}, plugins: [{path: "./plugin.grit"}]}),
		);

		for (const [name, code] of Object.entries(files)) {
			await mkdir(path.dirname(path.join(root, name)), {recursive: true});
			await writeFile(path.join(root, name), code);
		}

		const result = spawnSync(
			path.join(packagePaths.repoDir, "node_modules", ".bin", "biome"),
			["lint", "--reporter=github", "--max-diagnostics=1000", "."],
			{cwd: root, encoding: "utf8"},
		);

		assert.doesNotMatch(`${result.stdout}${result.stderr}`, /Failed to compile|title=parse/);

		return result.stdout
			.split("\n")
			.flatMap((line) => {
				const found = report_line.exec(line);

				return found ? [`${path.basename(found[1] ?? "")}:${found[2]}`] : [];
			})
			.toSorted();
	} finally {
		await rm(root, {recursive: true, force: true});
	}
};

test("the outer database plugin reports each forbidden form once and no allowed one", async () => {
	const files = Object.fromEntries(Object.entries({...reported_lines, ...silent_lines}).map(([name, code]) => [`${name}.ts`, `${code}\n`]));

	assert.deepEqual(
		await lintWithPlugin(files),
		Object.keys(reported_lines)
			.map((name) => `${name}.ts:1`)
			.toSorted(),
	);
});

test("the outer database plugin reports every use in one callback", async () => {
	const code = [
		"database.transaction(async (transaction) => {",
		"\tawait database.insert(orderTable).values(order);",
		"\tawait database.delete(orderTable);",
		"\tawait saveOrder(database, order);",
		"});",
		"",
	].join("\n");

	assert.deepEqual(await lintWithPlugin({"order.ts": code}), ["order.ts:2", "order.ts:3", "order.ts:4"]);
});

test("the outer database plugin reports the fourth Incorrect example of rule 4.3 and no Correct server example", async () => {
	const skillPaths = buildSkillPaths("server");
	const ruleNames = await readSkillRuleFileNames(skillPaths);
	const sources = await Promise.all(ruleNames.map((name) => readFile(path.join(skillPaths.rulesDir, name), "utf8")));
	const examples = sources.flatMap((source, index) => {
		const number = ruleNames[index]?.slice(0, 5) ?? "";

		return listRuleExampleFiles(source, number).filter((example) => example.filePath.endsWith(".ts"));
	});
	const files = Object.fromEntries(
		examples
			.filter((example) => example.filePath.includes("-correct") || example.filePath === "04-03/07-incorrect.ts")
			.map((example) => [example.filePath.replace("/", "-"), example.code]),
	);

	assert.deepEqual(await lintWithPlugin(files), ["04-03-07-incorrect.ts:6"]);
});
