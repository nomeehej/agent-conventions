import {spawn, spawnSync} from "node:child_process";
import {loadavg} from "node:os";
import {setTimeout} from "node:timers/promises";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 외부 명령의 상수
//
// load_limit        1분 부하가 이 값 이상인 동안에는 새 에이전트를 시작하지 않습니다.
// load_wait_ms      부하를 다시 확인하는 간격입니다.
// agent_timeout_ms  에이전트 한 번의 실행 시간 상한입니다.
// output_limit      동기 명령의 출력 상한입니다. [unit: byte]
// -----------------------------------------------------------------------------------------------------------------------------------------
const load_limit = 12;
const load_wait_ms = 15_000;
const agent_timeout_ms = 1_200_000;
const output_limit = 67_108_864;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 명령의 결과
//
// status  종료 코드입니다. 시작하지 못했거나 신호로 끝난 경우에는 null입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CommandResult {
	status: number | null;
	stdout: string;
	stderr: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 동기 명령의 실행
//
// @desc  명령을 끝까지 실행하여 종료 코드와 출력을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runCommand = (command: string, args: string[], cwd: string): CommandResult => {
	const result = spawnSync(command, args, {cwd, encoding: "utf8", maxBuffer: output_limit});

	return {status: result.status, stdout: result.stdout ?? "", stderr: result.error?.message ?? result.stderr ?? ""};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 부하가 낮아질 때까지의 대기
//
// @desc  1분 부하가 상한보다 낮아지면 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const waitForLoad = async (): Promise<void> => {
	if ((loadavg()[0] ?? 0) < load_limit) return;

	await setTimeout(load_wait_ms);
	await waitForLoad();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// claude 명령의 입력
//
// prompt  표준 입력에 보내는 요청입니다.
// cwd     명령을 실행하는 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RunClaudeParams {
	args: string[];
	prompt: string;
	cwd: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// claude 명령의 실행
//
// @desc        부하가 낮을 때 `claude`를 시작하여, 표준 입력에 요청을 보내고 결과를 반환합니다.
// @constraint  세션 안에서 시작이 거부되는 경우에도 환경 변수를 바꾸지 않고, 실패를 그대로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runClaude = async (params: RunClaudeParams): Promise<CommandResult> => {
	await waitForLoad();

	return new Promise((resolve) => {
		const child = spawn("claude", params.args, {cwd: params.cwd, timeout: agent_timeout_ms});
		const stdout: Buffer[] = [];
		const stderr: Buffer[] = [];

		child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
		child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
		child.on("error", (error) => resolve({status: null, stdout: "", stderr: error.message}));
		child.on("close", (status) => resolve({status, stdout: Buffer.concat(stdout).toString(), stderr: Buffer.concat(stderr).toString()}));
		child.stdin.end(params.prompt);
	});
};
