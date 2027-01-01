import assert from "node:assert/strict";
import {mkdir, mkdtemp, rm, writeFile} from "node:fs/promises";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령 테스트의 경로와 환경
//
// packageDir  `package.json`이 저장소의 루트에 있으므로 repoDir과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(currentDir, "..");
const packageDir = repoDir;
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const packageBinDir = path.join(packageDir, "node_modules/.bin");
const nodeBinDir = path.dirname(process.execPath);
// biome-ignore lint/style/useNamingConvention: PATH는 OS가 정한 환경변수 이름입니다.
const commandEnv = {...process.env, PATH: [packageBinDir, nodeBinDir, process.env.PATH ?? ""].join(path.delimiter)};
const tsxCliPath = path.join(packageDir, "node_modules", "tsx", "dist", "cli.mjs");
const buildModulePath = path.join(packageDir, "script", "build.ts");
const checkGeneratedModulePath = path.join(packageDir, "script", "check-generated.ts");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령 테스트용 스킬의 생성
//
// @desc  규칙이 하나인 스킬의 파일을 스킬 루트에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const writeCliSkillFixture = async (skillRootDir: string, skillName: string): Promise<void> => {
	const skillDir = path.join(skillRootDir, skillName);
	const rulesDir = path.join(skillDir, "rules");
	await mkdir(rulesDir, {recursive: true});
	await writeFile(path.join(skillDir, "SKILL.md"), "# CLI Fixture\n\n<!-- rules:start -->\n<!-- rules:end -->\n", "utf8");
	await writeFile(
		path.join(rulesDir, "01-01-fixture-rule.md"),
		"---\nlayer: brief\n---\n\n# 표본\n\n요지입니다.\n\n**Correct (바른 예입니다):**\n\n```ts\ngood();\n```\n",
		"utf8",
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패키지 명령의 실행
//
// @desc  npm으로 명령을 실행하며, npm을 실행할 수 없는 경우 `package.json`의 스크립트를 직접 실행하여 결과를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const runPackageCommand = (args: string[]) => {
	const npmCheckResult = spawnSync(npmCommand, ["--version"], {cwd: repoDir, encoding: "utf8", env: commandEnv});
	if (npmCheckResult.status === 0) return spawnSync(npmCommand, args, {cwd: repoDir, encoding: "utf8", env: commandEnv});

	const runIndex = args.indexOf("run");
	const scriptName = args[runIndex + 1];
	if (runIndex === -1 || !scriptName) throw new Error(`Unsupported package command without npm: ${args.join(" ")}`);

	const separatorIndex = args.indexOf("--", runIndex + 2);
	const passthroughArgs = separatorIndex === -1 ? args.slice(runIndex + 2) : args.slice(separatorIndex + 1);
	const packageSource = readFileSync(path.join(packageDir, "package.json"), "utf8");
	const packageJson = JSON.parse(packageSource) as {scripts: Record<string, string>};
	const scriptCommand = packageJson.scripts[scriptName];
	if (!scriptCommand) throw new Error(`Unknown package script: ${scriptName}`);

	const [command, ...scriptArgs] = scriptCommand.split(/\s+/);

	return spawnSync(command, [...scriptArgs, ...passthroughArgs], {cwd: packageDir, encoding: "utf8", env: commandEnv});
};

test("the generated-output check runs for one skill", () => {
	const directResult = runPackageCommand(["--prefix", packageDir, "run", "check:generated", "--", "--skill=typescript"]);

	assert.equal(directResult.status, 0, directResult.stderr);
});

test("validate script succeeds for the react skill", () => {
	const result = runPackageCommand(["--prefix", packageDir, "run", "validate", "--", "--skill=react"]);

	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /Validated react:/);
});

test("build script regenerates every buildable skill", () => {
	const result = runPackageCommand(["--prefix", packageDir, "run", "build"]);

	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /Wrote SKILL\.md/);
});

test("build CLI renders a fixture skill root", async () => {
	const temporaryDir = await mkdtemp(path.join(tmpdir(), "agent-conventions-build-cli-"));
	const skillRootDir = path.join(temporaryDir, "skill");

	try {
		await writeCliSkillFixture(skillRootDir, "fixture");
		const result = spawnSync(process.execPath, [tsxCliPath, buildModulePath, "--skill=fixture", `--skill-root=${skillRootDir}`], {
			cwd: packageDir,
			encoding: "utf8",
		});

		assert.equal(result.status, 0, result.stderr);
		assert.equal((result.stdout.match(/Wrote SKILL\.md/g) ?? []).length, 1, result.stdout);
	} finally {
		await rm(temporaryDir, {recursive: true, force: true});
	}
});

test("generated-output check CLI rejects a skill that is not buildable", () => {
	const missingSkillName = "missing-generated-check-fixture";
	const result = spawnSync(process.execPath, [tsxCliPath, checkGeneratedModulePath, `--skill=${missingSkillName}`], {
		cwd: packageDir,
		encoding: "utf8",
	});

	assert.notEqual(result.status, 0);
	assert.match(result.stderr, new RegExp(`Skill "${missingSkillName}" is not buildable`));
});
