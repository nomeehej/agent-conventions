import {randomBytes} from "node:crypto";
import {existsSync, realpathSync} from "node:fs";
import {cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";

import {packagePaths} from "../config.js";
import {version_current, version_none} from "./_constant/version.js";
import {runCommand} from "./command.js";
import type {Trial, TrialRun, TrialTask} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 작업 폴더를 만드는 상수
//
// check_packages  스킬의 검사를 작업 폴더에서 실행하는 데 필요한 패키지입니다. 저장소의 `node_modules`에서 복사합니다.
// scaffold        모든 과제의 작업 폴더에 두는 설정 파일입니다.
// skill_guide     스킬이 있는 작업 폴더의 `AGENTS.md`입니다. 프로젝트가 스킬을 연결할 때 적는 목록과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const check_packages = /^(?:oxc-parser|@oxc-project|@oxc-parser|postcss|nanoid|picocolors|source-map-js)$/;
const id_bytes = 3;
const scaffold: Record<string, string> = {
	"package.json": `${JSON.stringify(
		{
			name: "library",
			private: true,
			type: "module",
			dependencies: {
				"@hono/zod-openapi": "^1.7.1",
				"@tanstack/react-query": "^5.104.2",
				clsx: "^2.1.1",
				dayjs: "^1.11.23",
				"drizzle-orm": "^0.45.4",
				"es-toolkit": "^1.52.0",
				hono: "^4.13.28",
				nuqs: "^2.10.2",
				react: "^19.3.0",
				"react-error-boundary": "^6.0.0",
				zod: "^4.2.1",
			},
			devDependencies: {"oxc-parser": "^0.127.0", postcss: "^8.5.0", typescript: "^7.0.2", vitest: "5.0.5"},
		},
		undefined,
		"\t",
	)}\n`,
	"biome.json": `${JSON.stringify(
		{
			formatter: {indentStyle: "tab", indentWidth: 2, lineWidth: 140, bracketSpacing: false, expand: "never"},
			assist: {actions: {source: {organizeImports: "off"}}},
		},
		undefined,
		"\t",
	)}\n`,
	"tsconfig.json": `${JSON.stringify({compilerOptions: {jsx: "react-jsx", strict: true, paths: {"@/*": ["./src/*"]}}}, undefined, "\t")}\n`,
};
const skill_guide = `# 코딩 컨벤션

작업에 맞는 스킬의 \`SKILL.md\`를 읽고 따릅니다.

- React와 TSX 작업은 \`convention-react\`(.claude/skills/react/SKILL.md)를 사용합니다.
- TypeScript 작업은 \`convention-typescript\`(.claude/skills/typescript/SKILL.md)를 사용합니다.
- CSS 작업은 \`convention-css\`(.claude/skills/css/SKILL.md)를 사용합니다.
- 주석만 추가하거나 고치는 작업은 \`convention-comment\`(.claude/skills/comment/SKILL.md)를 사용합니다.
- 서버의 주소, 업무 동작, 쿼리, 표 작업은 \`convention-server\`(.claude/skills/server/SKILL.md)를 사용합니다.
- 테스트 설계, 작성, 검토는 \`convention-testing\`(.claude/skills/testing/SKILL.md)을 사용합니다.
`;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제의 조회
//
// @desc  `trial/tasks/`의 폴더마다 요청의 글, 스킬의 이름, 원본 파일의 폴더를 읽어 이름의 차례로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readTasks = async (tasksDir: string = path.join(packagePaths.repoDir, "trial", "tasks")): Promise<TrialTask[]> => {
	const names = (await readdir(tasksDir, {withFileTypes: true})).filter((entry) => entry.isDirectory()).map((entry) => entry.name);

	return Promise.all(
		names.toSorted().map(async (name) => {
			const taskDir = path.join(tasksDir, name);
			const settings: {skills: string[]} = JSON.parse(await readFile(path.join(taskDir, "task.json"), "utf8"));
			const text = await readFile(path.join(taskDir, "task.md"), "utf8");

			return {name, text, skills: settings.skills, files: path.join(taskDir, "file")};
		}),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판의 커밋 조회
//
// @desc  git ref인 판의 커밋을 반환하며, `none`과 `worktree`는 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const resolveCommit = (version: string): string | undefined => {
	if (version === version_none || version === version_current) return undefined;

	const result = runCommand("git", ["rev-parse", "--verify", "--short", "--end-of-options", `${version}^{commit}`], packagePaths.repoDir);
	if (result.status !== 0) throw new Error(`스킬의 판을 찾지 못했습니다(${version}): ${result.stderr.trim()}`);

	return result.stdout.trim();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판의 스킬 설치
//
// @desc        판의 `skill/`에서 `SKILL.md`가 있는 폴더와 `check-kit/`을 작업 폴더의 `.claude/skills/`에 복사합니다.
// @constraint  git ref의 판은 작업 폴더에 git 기록이 남지 않도록 `git archive`로 꺼냅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const installSkills = async (commit: string | undefined, workDir: string): Promise<void> => {
	const archiveDir = await mkdtemp(path.join(tmpdir(), "trial-skill-"));

	try {
		if (commit !== undefined) {
			const tarPath = path.join(archiveDir, "skill.tar");
			const archived = runCommand("git", ["archive", "--format=tar", `--output=${tarPath}`, commit, "skill"], packagePaths.repoDir);
			const extracted = archived.status === 0 ? runCommand("tar", ["-xf", tarPath, "-C", archiveDir], archiveDir) : archived;
			if (extracted.status !== 0) throw new Error(`스킬의 판을 꺼내지 못했습니다(${commit}): ${extracted.stderr.trim()}`);
		}

		const skillRoot = commit === undefined ? packagePaths.skillRootDir : path.join(archiveDir, "skill");
		const entries = (await readdir(skillRoot, {withFileTypes: true})).filter((entry) => entry.isDirectory());
		const names = entries
			.map((entry) => entry.name)
			.filter((name) => name === "check-kit" || existsSync(path.join(skillRoot, name, "SKILL.md")));

		for (const name of names) await cp(path.join(skillRoot, name), path.join(workDir, ".claude", "skills", name), {recursive: true});
	} finally {
		await rm(archiveDir, {recursive: true, force: true});
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사 패키지의 복사
//
// @desc  저장소의 `node_modules`에서 검사가 가져오는 패키지만 작업 폴더에 복사합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const copyPackages = async (workDir: string): Promise<void> => {
	const modulesDir = path.join(packagePaths.repoDir, "node_modules");
	const names = (await readdir(modulesDir)).filter((name) => check_packages.test(name));

	for (const name of names) {
		await cp(path.join(modulesDir, name), path.join(workDir, "node_modules", name), {recursive: true, dereference: true});
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// subagent에게 보내는 글의 입력
//
// text  과제의 요청입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface SubagentPromptParams {
	workDir: string;
	text: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 에이전트에게 보내는 요청
//
// @desc  세션 밖의 subagent에게 작업 폴더를 맡길 때 전달하는 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildSubagentPrompt = (params: SubagentPromptParams): string =>
	[
		`\`${params.workDir}\` 폴더를 프로젝트의 루트로 삼아 아래 요청을 처리합니다.`,
		"그 폴더에 `AGENTS.md`가 있으면 먼저 읽고 따릅니다. 폴더 밖의 파일은 읽거나 바꾸지 않습니다.",
		"",
		params.text,
	].join("\n");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 작업 폴더를 만드는 입력
//
// versions  실행할 스킬의 판입니다.
// repeat    과제와 판의 조합마다 만드는 실행의 수입니다.
// outDir    결과를 저장하는 폴더이며, 저장소의 밖이어야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface PrepareTrialParams {
	versions: string[];
	tasks: TrialTask[];
	repeat: number;
	outDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행마다의 작업 폴더 생성
//
// @desc        과제, 판, 반복마다 원본 파일, 판의 스킬, 요청의 글을 담은 폴더를 만들고 `trial.json`을 저장합니다.
// @constraint  다른 실행의 결과를 읽을 수 없도록, 작업 폴더는 결과 폴더 밖의 임시 폴더에 하나씩 만듭니다.
// @constraint  임시 폴더가 지워진 뒤에도 읽은 파일을 가릴 수 있도록, 설치한 스킬을 실행 폴더의 `skills/`에도 둡니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const prepareTrial = async (params: PrepareTrialParams): Promise<Trial> => {
	await mkdir(params.outDir, {recursive: true});
	const repoRelative = path.relative(realpathSync(packagePaths.repoDir), realpathSync(params.outDir));
	if (!repoRelative.startsWith("..")) throw new Error(`결과 폴더는 저장소 밖에 둡니다: ${params.outDir}`);
	if (existsSync(path.join(params.outDir, "trial.json"))) throw new Error(`이미 시험이 있는 폴더입니다: ${params.outDir}`);

	const commits = new Map(params.versions.map((version) => [version, resolveCommit(version)]));
	const combinations = params.tasks.flatMap((task) =>
		params.versions.flatMap((version) => Array.from({length: params.repeat}, () => ({task, version}))),
	);
	const runs: TrialRun[] = [];

	for (const combination of combinations) {
		const id = `${combination.task.name}-${randomBytes(id_bytes).toString("hex")}`;
		const workDir = realpathSync(await mkdtemp(path.join(tmpdir(), "trial-work-")));
		const runDir = path.join(params.outDir, "run", id);
		const commit = commits.get(combination.version);

		await cp(combination.task.files, workDir, {recursive: true});

		for (const [name, content] of Object.entries(scaffold)) await writeFile(path.join(workDir, name), content, "utf8");

		await cp(workDir, path.join(runDir, "before"), {recursive: true});
		await copyPackages(workDir);

		if (combination.version !== version_none) {
			await installSkills(commit, workDir);
			await cp(path.join(workDir, ".claude", "skills"), path.join(runDir, "skills"), {recursive: true});
			await writeFile(path.join(workDir, "AGENTS.md"), skill_guide, "utf8");
			await writeFile(path.join(workDir, "CLAUDE.md"), "@AGENTS.md\n", "utf8");
		}

		await writeFile(path.join(runDir, "prompt.md"), buildSubagentPrompt({workDir, text: combination.task.text}), "utf8");
		await writeFile(path.join(runDir, "task.md"), combination.task.text, "utf8");

		runs.push({id, task: combination.task.name, skills: combination.task.skills, version: combination.version, commit, workDir});
	}

	const trial: Trial = {runs};
	await writeFile(path.join(params.outDir, "trial.json"), `${JSON.stringify(trial, undefined, "\t")}\n`, "utf8");

	return trial;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시험 기록의 조회
//
// @desc  결과 폴더의 `trial.json`을 읽어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readTrial = async (outDir: string): Promise<Trial> => JSON.parse(await readFile(path.join(outDir, "trial.json"), "utf8"));
