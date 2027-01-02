import {mkdtemp, readFile, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {parseArgs} from "node:util";

import {version_current, version_none} from "../src/trial/_constant/version.js";
import {prepareTrial, readTasks, readTrial} from "../src/trial/prepare.js";
import {mergeScores, renderReport} from "../src/trial/report.js";
import {runTrial} from "../src/trial/run.js";
import {scoreTrial} from "../src/trial/score.js";
import type {ReviewMode} from "../src/trial/score.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시험 명령의 상수
//
// usage  단계 없이 실행하면 세 단계를 차례로 실행합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const usage = `쓰는 법:
  npm run trial -- [--version=<ref|worktree|none>]... [--task=<이름>]... [--repeat=1] [--out=<폴더>]
  npm run trial -- prepare [같은 선택]
  npm run trial -- run <결과 폴더> [--model=sonnet] [--effort=medium] [--parallel=3]
  npm run trial -- score <결과 폴더> [--review=claude|file|none] [--review-model=opus] [--again]
  npm run trial -- report <결과 폴더>...`;
const steps = new Set(["prepare", "run", "score", "report"]);
const review_modes: ReviewMode[] = ["claude", "file", "none"];

const command = parseArgs({
	allowPositionals: true,
	options: {
		version: {type: "string", multiple: true, default: [version_current, version_none]},
		task: {type: "string", multiple: true},
		repeat: {type: "string", default: "1"},
		out: {type: "string"},
		model: {type: "string", default: "sonnet"},
		effort: {type: "string", default: "medium"},
		parallel: {type: "string", default: "3"},
		review: {type: "string", default: "claude"},
		"review-model": {type: "string", default: "opus"},
		again: {type: "boolean", default: false},
	},
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 작업 폴더 준비 단계
//
// @desc  고른 과제와 판의 작업 폴더를 만들고 결과 폴더의 경로를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const prepare = async (): Promise<string> => {
	const tasks = await readTasks();
	const chosen = command.values.task ?? tasks.map((task) => task.name);
	const unknown = chosen.filter((name) => !tasks.some((task) => task.name === name));
	if (unknown.length > 0) {
		throw new Error(`없는 과제입니다: ${unknown.join(", ")}. 있는 과제: ${tasks.map((task) => task.name).join(", ")}`);
	}

	const repeat = Number(command.values.repeat);
	if (!Number.isInteger(repeat) || repeat < 1) throw new Error(`--repeat는 1 이상의 정수입니다: ${command.values.repeat}`);

	const outDir =
		command.values.out === undefined ? await mkdtemp(path.join(tmpdir(), "convention-trial-")) : path.resolve(command.values.out);
	const selected = tasks.filter((task) => chosen.includes(task.name));
	const trial = await prepareTrial({versions: [...new Set(command.values.version)], tasks: selected, repeat, outDir});

	console.log(`결과 폴더: ${outDir}`);
	for (const run of trial.runs) console.log(`  ${run.id}  ${run.version}  ${run.workDir}`);

	return outDir;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 에이전트 실행 단계
//
// @desc     결과 폴더의 실행을 모두 진행하며, 실패한 실행이 있으면 다른 방법을 출력합니다.
// @caution  세션 안에서 `claude`의 시작이 거부되면, 환경 변수를 바꾸지 않고 subagent에게 맡깁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const run = async (outDir: string): Promise<void> => {
	const trial = await readTrial(outDir);
	const failures = await runTrial({
		outDir,
		trial,
		model: command.values.model,
		effort: command.values.effort,
		parallel: Number(command.values.parallel) || 1,
	});
	if (failures.length === 0) return;

	for (const failure of failures) console.error(failure);

	console.error(
		"claude를 시작할 수 없으면 run/<실행>/prompt.md를 sonnet subagent에게 맡기고, 그 세션 기록을 run/<실행>/transcript.jsonl로 복사합니다.",
	);
	process.exitCode = 1;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 채점 단계
//
// @desc  결과 폴더의 실행을 채점하여 표를 출력하고 `score.md`에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const score = async (outDir: string): Promise<void> => {
	const review = review_modes.find((mode) => mode === command.values.review);
	if (review === undefined) throw new Error(`--review는 ${review_modes.join(", ")} 가운데 하나입니다: ${command.values.review}`);

	const trial = await readTrial(outDir);
	const scores = await scoreTrial({outDir, trial, review, reviewModel: command.values["review-model"], isAgain: command.values.again});
	const report = renderReport(scores);

	await writeFile(path.join(outDir, "score.md"), `${report}\n`, "utf8");
	console.log(report);
	console.log(`\n위반과 리뷰 요청: ${path.join(outDir, "score.json")}, ${path.join(outDir, "run")}, ${path.join(outDir, "verdict")}`);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표를 다시 만드는 단계
//
// @desc  채점한 결과 폴더의 `score.json`을 합쳐 표를 출력하며, 다시 채점하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const report = async (outDirs: string[]): Promise<void> => {
	const folders = await Promise.all(outDirs.map(async (dir) => JSON.parse(await readFile(path.join(dir, "score.json"), "utf8"))));

	console.log(renderReport(mergeScores(folders)));
};

const [step, target] = command.positionals;
if (step !== undefined && !steps.has(step)) throw new Error(usage);
if (step !== undefined && step !== "prepare" && target === undefined) throw new Error(usage);

if (step === "prepare") {
	await prepare();
} else if (step === "run") {
	await run(path.resolve(target ?? ""));
} else if (step === "score") {
	await score(path.resolve(target ?? ""));
} else if (step === "report") {
	await report(command.positionals.slice(1).map((dir) => path.resolve(dir)));
} else {
	const outDir = await prepare();

	await run(outDir);
	await score(outDir);
}
