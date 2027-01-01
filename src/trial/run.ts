import {readFile, writeFile} from "node:fs/promises";
import path from "node:path";

import {runClaude} from "./command.js";
import type {Trial, TrialRun} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 에이전트 실행의 상수
//
// parallel_limit  동시에 실행하는 에이전트의 최대 수입니다.
// failure_chars   실패한 실행의 출력에서 오류 문구로 남기는 글자 수입니다.
// allowed_tools   작업 폴더 안의 편집 말고 허용하는 도구입니다. 스킬을 켜고 스킬의 검사를 실행합니다.
// denied_tools    토큰을 따로 쓰거나 작업 폴더 밖을 읽는 도구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parallel_limit = 3;
const failure_chars = 500;
const allowed_tools = ["Skill", "Bash(node .claude/skills/*)"];
const denied_tools = ["Agent", "WebFetch", "WebSearch"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 에이전트 실행의 입력
//
// model     에이전트의 모델입니다.
// effort    에이전트의 reasoning effort입니다.
// parallel  동시에 실행하는 수입니다. 3보다 크게 지정해도 3입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RunTrialParams {
	outDir: string;
	trial: Trial;
	model: string;
	effort: string;
	parallel: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// claude의 인자를 만드는 입력
//
// workDir  에이전트가 작업하는 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface AgentArgsParams {
	workDir: string;
	model: string;
	effort: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// claude의 인자
//
// @desc        작업 폴더의 설정과 스킬만 읽는 `claude -p`의 인자를 반환합니다.
// @constraint  유저의 설정, 플러그인, 스킬, 기억이 판의 차이에 섞이지 않도록 project 설정만 읽습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildAgentArgs = (params: AgentArgsParams): string[] => [
	"-p",
	"--model",
	params.model,
	"--effort",
	params.effort,
	"--setting-sources",
	"project",
	"--strict-mcp-config",
	"--settings",
	JSON.stringify({autoMemoryEnabled: false}),
	"--permission-mode",
	"acceptEdits",
	"--permission-prompts",
	"none",
	"--output-format",
	"stream-json",
	"--verbose",
	"--no-session-persistence",
	"--allowedTools",
	...allowed_tools,
	`Bash(node ${params.workDir}/.claude/skills/*)`,
	"--disallowedTools",
	...denied_tools,
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나의 입력
//
// params  시험 전체의 입력입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RunAgentParams {
	run: TrialRun;
	params: RunTrialParams;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나
//
// @desc  작업 폴더에서 에이전트를 실행하여 기록을 `stream.jsonl`에 저장하며, 실패한 경우 오류 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const runAgent = async (request: RunAgentParams): Promise<string | undefined> => {
	const runDir = path.join(request.params.outDir, "run", request.run.id);
	const text = await readFile(path.join(runDir, "task.md"), "utf8");
	const result = await runClaude({
		args: buildAgentArgs({workDir: request.run.workDir, model: request.params.model, effort: request.params.effort}),
		prompt: text,
		cwd: request.run.workDir,
	});

	await writeFile(path.join(runDir, "stream.jsonl"), result.stdout, "utf8");

	console.log(`${request.run.id}: ${result.status === 0 ? "끝남" : "실패"}`);

	return result.status === 0 ? undefined : `${request.run.id}: ${(result.stderr || result.stdout).slice(0, failure_chars)}`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시험의 모든 실행
//
// @desc        실행을 최대 3개씩 동시에 진행하며, 실패한 실행의 문구를 반환합니다.
// @constraint  같은 폴더를 두 번 실행하지 않도록, 이미 기록이 있는 실행은 건너뜁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runTrial = async (params: RunTrialParams): Promise<string[]> => {
	const waiting: TrialRun[] = [];

	for (const run of params.trial.runs) {
		const record = await readFile(path.join(params.outDir, "run", run.id, "stream.jsonl"), "utf8").catch(() => "");

		if (record === "") waiting.push(run);
		else console.log(`${run.id}: 기록이 있어 건너뜀`);
	}

	const failures: string[] = [];

	const takeNext = async (): Promise<void> => {
		const run = waiting.shift();
		if (run === undefined) return;

		const failure = await runAgent({run, params});

		if (failure !== undefined) failures.push(failure);

		await takeNext();
	};

	const workers = Math.max(1, Math.min(params.parallel, parallel_limit));
	await Promise.all(Array.from({length: workers}, takeNext));

	return failures;
};
