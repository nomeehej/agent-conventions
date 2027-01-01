import {spawnSync} from "node:child_process";
import {cp, mkdtemp, rm, symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";

import {packagePaths} from "../src/config.js";
import {writeRuleExamples} from "../src/rule-examples.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 예제 검사의 명령
//
// commandsByMode  `lint`는 Biome과 Stylelint를, `types`는 타입 검사를 실행합니다.
// reportPattern   도구의 출력에 적힌 예제 파일의 위치입니다. `경로:줄:칸`과 `경로(줄,칸)`을 모두 찾습니다.
//
// @desc  두 층 스킬의 예제를 옛 구조의 예제와 같은 경로의 파일로 꺼내, 같은 설정으로 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const commandsByMode: Record<string, string[][]> = {
	lint: [
		["biome", "lint", "--config-path=skill/examples.biome.json", "skill"],
		["biome", "lint", "--config-path=skill/incorrect.biome.json", "skill"],
		["stylelint", "--config", "skill/stylelint.config.mjs", "skill/*/examples/**/*-correct*.css"],
		["stylelint", "--config", "skill/incorrect.stylelint.config.mjs", "skill/*/examples/**/*-incorrect*.css"],
	],
	types: [["tsc", "-p", "skill/examples.tsconfig.json"]],
};
const reportPattern = /skill\/([a-z]+\/examples\/[\w./-]+?\.[a-z]+)(?::(\d+):(\d+)|\((\d+),(\d+)\))?/g;

const commands = commandsByMode[process.argv[2] ?? ""];
if (!commands) throw new Error("Usage: tsx script/check-examples.ts <lint|types>");

const root = await mkdtemp(path.join(tmpdir(), "rule-examples-"));

try {
	await cp(packagePaths.skillRootDir, path.join(root, "skill"), {recursive: true});
	await cp(path.join(packagePaths.repoDir, "package.json"), path.join(root, "package.json"));
	await symlink(path.join(packagePaths.repoDir, "node_modules"), path.join(root, "node_modules"));
	const origins = await writeRuleExamples(path.join(root, "skill"));

	for (const [name = "", ...args] of commands) {
		const result = spawnSync(path.join(packagePaths.repoDir, "node_modules", ".bin", name), args, {cwd: root, encoding: "utf8"});
		const report = `${result.stdout}${result.stderr}`.replace(reportPattern, (...found: string[]) => {
			const [match = "", examplePath = "", line, column, tscLine, tscColumn] = found;
			const origin = origins.get(examplePath);
			if (!origin) return match;

			const position = Number(line ?? tscLine ?? 1);

			return `skill/${origin.ruleFile}:${origin.line + position - 1}:${column ?? tscColumn ?? 1}`;
		});

		process.stdout.write(report);
		if (result.status !== 0) process.exitCode = 1;
	}
} finally {
	await rm(root, {recursive: true, force: true});
}
