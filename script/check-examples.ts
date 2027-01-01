import {spawnSync} from "node:child_process";
import {cp, mkdtemp, rm, symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import stylelint from "stylelint";
import type {Config} from "stylelint";

import incorrectStylelintConfig from "../skill/incorrect.stylelint.config.ts";
import stylelintConfig from "../skill/stylelint.config.ts";
import {packagePaths} from "../src/config.js";
import {writeRuleExamples} from "../src/rule-examples.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 검사의 명령
//
// commandsByMode  `lint`는 Biome을, `types`는 타입 검사를 실행합니다.
// stylesByMode    `lint`는 Stylelint도 실행합니다. Stylelint는 TypeScript 7로 `.ts` 설정을 읽지 못하므로, Node API에 설정을 전달합니다.
// reportPattern   도구의 출력에 적힌 예제 파일의 위치입니다. `경로:줄:칸`과 `경로(줄,칸)`을 모두 찾습니다.
//
// @desc  저장소를 복사한 폴더에 규칙의 코드 블록을 `<스킬>/examples/`의 파일로 꺼내 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const commandsByMode: Record<string, string[][]> = {
	lint: [
		["biome", "lint", "--config-path=skill/examples.biome.json", "skill"],
		["biome", "lint", "--config-path=skill/incorrect.biome.json", "skill"],
	],
	types: [["tsc", "-p", "skill/examples.tsconfig.json"]],
};
const stylesByMode: Record<string, {config: Config; files: string}[]> = {
	lint: [
		{config: stylelintConfig, files: "skill/*/examples/**/*-correct*.css"},
		{config: incorrectStylelintConfig, files: "skill/*/examples/**/*-incorrect*.css"},
	],
};
const reportPattern = /skill\/([a-z]+\/examples\/[\w./-]+?\.[a-z]+)(?::(\d+):(\d+)|\((\d+),(\d+)\))?/g;

const mode = process.argv[2] ?? "";
const commands = commandsByMode[mode];
if (!commands) throw new Error("Usage: tsx script/check-examples.ts <lint|types>");

const root = await mkdtemp(path.join(tmpdir(), "rule-examples-"));

try {
	await cp(packagePaths.skillRootDir, path.join(root, "skill"), {recursive: true});
	await cp(path.join(packagePaths.repoDir, "package.json"), path.join(root, "package.json"));
	await symlink(path.join(packagePaths.repoDir, "node_modules"), path.join(root, "node_modules"));
	const origins = await writeRuleExamples(path.join(root, "skill"));

	const writeReport = (text: string) => {
		const report = text.replace(reportPattern, (...found: string[]) => {
			const [match = "", examplePath = "", line, column, tscLine, tscColumn] = found;
			const origin = origins.get(examplePath);
			if (!origin) return match;

			const position = Number(line ?? tscLine ?? 1);

			return `skill/${origin.ruleFile}:${origin.line + position - 1}:${column ?? tscColumn ?? 1}`;
		});

		process.stdout.write(report);
	};

	for (const [name = "", ...args] of commands) {
		const result = spawnSync(path.join(packagePaths.repoDir, "node_modules", ".bin", name), args, {cwd: root, encoding: "utf8"});

		writeReport(`${result.stdout}${result.stderr}`);
		if (result.status !== 0) process.exitCode = 1;
	}

	for (const {config, files} of stylesByMode[mode] ?? []) {
		const linted = await stylelint.lint({config, files, cwd: root, configBasedir: path.join(root, "skill")});
		const lines = linted.results.flatMap(({source = "", warnings, invalidOptionWarnings}) => [
			...warnings.map(({line, column, text}) => `${path.relative(root, source)}:${line}:${column}: ${text}\n`),
			...invalidOptionWarnings.map(({text}) => `${text}\n`),
		]);

		writeReport(lines.join(""));
		if (linted.errored) process.exitCode = 1;
	}
} finally {
	await rm(root, {recursive: true, force: true});
}
