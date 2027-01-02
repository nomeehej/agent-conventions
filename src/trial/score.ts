import {createHash} from "node:crypto";
import {existsSync} from "node:fs";
import {mkdir, readdir, readFile, rename, writeFile} from "node:fs/promises";
import path from "node:path";

import {version_none} from "./_constant/version.js";
import {runChecks, selectSkills} from "./checks.js";
import {readSkillFiles} from "./conventions.js";
import {collectDiff, readAddedLines} from "./diff.js";
import {askReviewer, buildReviewPrompt, dropCounted, parseReviewAnswer, readReviewRules, readRuleId} from "./review.js";
import type {AskReviewerParams, ReviewReply, ReviewRule} from "./review.js";
import {readSession} from "./session.js";
import type {Finding, RunUsage, Trial, TrialRun} from "./types.js";
import {buildVerdictPrompt, parseVerdictAnswer} from "./verdict.js";
import type {VerdictChange} from "./verdict.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 채점의 상수
//
// token_per_char     컨벤션 파일의 글자 수에 곱해 토큰을 추정하는 값입니다. 이 저장소의 `SKILL.md`를 sonnet에 보내 잰 값입니다.
// record_files       실행 기록의 파일입니다. 사람이 복사한 subagent의 기록이 `run`의 기록보다 앞섭니다.
// answer_hash_chars  리뷰의 답 파일 이름에 붙이는, 모델과 요청의 해시 글자 수입니다.
// failed_suffix      해석하지 못한 답 파일의 이름에 붙여, 다시 묻되 비용을 낸 답은 남깁니다.
// verdict_folder     과제마다의 판정 요청과 답을 두는, 결과 폴더의 폴더입니다.
// review_schema      첫 리뷰의 답의 형식입니다.
// verdict_schema     판정의 답의 형식이며, 모양마다 판정을 한 번 적고 위반인 모양의 곳을 모두 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const token_per_char = 0.854;
const record_files = ["transcript.jsonl", "stream.jsonl"];
const answer_hash_chars = 8;
const failed_suffix = ".failed";
const verdict_folder = "verdict";
const review_schema = {
	type: "object",
	properties: {
		violations: {
			type: "array",
			items: {
				type: "object",
				properties: {rule: {type: "string"}, file: {type: "string"}, line: {type: "integer"}, why: {type: "string"}},
				required: ["rule", "file", "line", "why"],
			},
		},
	},
	required: ["violations"],
};
const verdict_schema = {
	type: "object",
	properties: {
		shapes: {
			type: "array",
			items: {
				type: "object",
				properties: {
					rule: {type: "string"},
					shape: {type: "string"},
					why: {type: "string"},
					violates: {type: "boolean"},
					places: {
						type: "array",
						items: {
							type: "object",
							properties: {change: {type: "integer"}, file: {type: "string"}, line: {type: "integer"}},
							required: ["change", "file", "line"],
						},
					},
				},
				required: ["rule", "shape", "why", "violates", "places"],
			},
		},
	},
	required: ["shapes"],
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰하는 방법
//
// @desc  claude는 `claude -p`를 실행하고, file은 저장한 답만 읽으며, none은 리뷰하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type ReviewMode = "claude" | "file" | "none";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나의 점수
//
// check          검사가 센, 실행이 만든 위반입니다.
// first          검사와 겹치지 않는 첫 리뷰의 위반이며, 판정할 규칙을 고르는 데만 씁니다.
// review         검사와 겹치지 않는 판정의 위반입니다. 판정하지 않은 경우에는 없습니다.
// other          검사가 찾았지만 바꾸기 전부터 있던 위반이며, 세지 않습니다.
// rejected       판정의 답에서 규칙, 파일, 줄이 맞지 않아 세지 않은 곳입니다.
// usage          실행의 사용량입니다. 실행 기록이 없는 경우에는 없습니다.
// reviewCostUsd  첫 리뷰의 비용과, 과제의 판정 비용을 실행 수로 나눈 값의 합입니다.
// answerFile     실행 폴더의 첫 리뷰 답 파일 이름입니다.
// verdictFile    결과 폴더를 기준으로 한 판정 답 파일입니다.
// flags          위반 수를 그대로 비교하면 안 되는 이유입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RunScore {
	id: string;
	task: string;
	version: string;
	commit?: string;
	check: Finding[];
	first?: Finding[];
	review?: Finding[];
	other: Finding[];
	rejected: string[];
	usage?: RunUsage;
	conventionTokens: number;
	reviewCostUsd?: number;
	answerFile?: string;
	verdictFile?: string;
	flags: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 채점의 입력
//
// review       리뷰하는 방법입니다.
// reviewModel  리뷰 모델입니다.
// isAgain      저장한 리뷰의 답이 있어도 다시 묻습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ScoreTrialParams {
	outDir: string;
	trial: Trial;
	review: ReviewMode;
	reviewModel: string;
	isAgain: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록을 찾는 입력
//
// workDir  에이전트가 작업한 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ReadUsageParams {
	runDir: string;
	workDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설치한 스킬의 폴더
//
// @desc  실행 폴더에 둔 스킬의 사본을 반환하며, 사본이 없는 옛 결과 폴더는 작업 폴더의 스킬을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findSkillDir = (request: ReadUsageParams): string | undefined =>
	[path.join(request.runDir, "skills"), path.join(request.workDir, ".claude", "skills")].find((dir) => existsSync(dir));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 전 파일의 조회
//
// @desc  실행 폴더의 `before/`에 있는 파일의 글을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readSources = async (runDir: string): Promise<string[]> => {
	const entries = await readdir(path.join(runDir, "before"), {recursive: true, withFileTypes: true});

	return Promise.all(entries.filter((entry) => entry.isFile()).map((entry) => readFile(path.join(entry.parentPath, entry.name), "utf8")));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록의 조회
//
// @desc  실행 기록의 사용량을 반환하며, 기록이 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readUsage = async (request: ReadUsageParams): Promise<RunUsage | undefined> => {
	for (const name of record_files) {
		const source = await readFile(path.join(request.runDir, name), "utf8").catch(() => "");
		if (source === "") continue;

		const skillDir = findSkillDir(request);
		const skillFiles = skillDir === undefined ? undefined : await readSkillFiles(skillDir);

		return readSession({source, workDir: request.workDir, skillFiles, sources: await readSources(request.runDir)});
	}

	return undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 답을 얻는 입력
//
// promptPath  이번 채점의 요청을 저장하는 파일입니다.
// answerPath  그 요청의 답을 저장하는 파일입니다.
// request     리뷰 모델에 보내는 입력입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ReadReviewParams {
	promptPath: string;
	answerPath: string;
	request: AskReviewerParams;
	params: ScoreTrialParams;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 답 파일 이름의 해시
//
// @desc  모델과 요청이 같은 경우에만 저장한 답을 쓰도록, 둘의 해시를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const hashRequest = (request: AskReviewerParams): string =>
	createHash("sha256").update(`${request.model}\n${request.prompt}`).digest("hex").slice(0, answer_hash_chars);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 답 조회
//
// @desc     같은 모델과 요청의 저장한 답이 있으면 그 답을, 없으면 리뷰 모델의 답을 저장하고 반환합니다.
// @caution  답을 얻지 못한 경우에는 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readReview = async (request: ReadReviewParams): Promise<ReviewReply | undefined> => {
	await writeFile(request.promptPath, request.request.prompt, "utf8");

	const saved = request.params.isAgain ? "" : await readFile(request.answerPath, "utf8").catch(() => "");
	if (saved !== "") return {answer: saved};
	if (request.params.review !== "claude") return undefined;

	const reply = await askReviewer(request.request);
	const text = typeof reply.answer === "string" ? reply.answer : JSON.stringify(reply.answer, undefined, "\t");
	await writeFile(request.answerPath, text, "utf8");

	return reply;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정할 실행의 변경
//
// rules  실행의 과제에서 리뷰하는 규칙입니다.
// named  첫 리뷰의 답에 적힌 규칙입니다. 첫 리뷰의 답이 없는 경우에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ReviewedChange extends VerdictChange {
	rules: ReviewRule[];
	named?: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 첫 리뷰까지 마친 실행
//
// change  판정할 변경입니다. 리뷰하지 않거나 바꾼 파일이 없는 경우에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ScoredRun {
	score: RunScore;
	change?: ReviewedChange;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나를 채점하는 입력
//
// params  시험 전체의 입력입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ScoreRunParams {
	run: TrialRun;
	params: ScoreTrialParams;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나의 채점
//
// @desc        변경을 비교하여 검사와 첫 리뷰의 위반, 토큰, 주의할 표시를 반환합니다.
// @constraint  검사의 위반과 리뷰의 위반은 합치지 않고 따로 반환합니다.
// @caution     저장한 리뷰의 답은 요청이 같은 경우에만 사용하며, 작업 폴더가 바뀌면 다시 묻습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const scoreRun = async (request: ScoreRunParams): Promise<ScoredRun> => {
	const runDir = path.join(request.params.outDir, "run", request.run.id);
	const files = await collectDiff({runDir, workDir: request.run.workDir});
	const added = readAddedLines(files);
	const changed = [...added].filter(([, lines]) => lines.size > 0).map(([file]) => file);
	const skills = selectSkills({taskSkills: request.run.skills, files: changed});
	const checks = runChecks({beforeDir: path.join(runDir, "before"), afterDir: path.join(runDir, "after"), skills, added});
	const usage = await readUsage({runDir, workDir: request.run.workDir});

	const flags = [
		...(usage === undefined ? ["실행 기록 없음"] : []),
		...(usage !== undefined && !usage.isFinished ? ["실행 실패"] : []),
		...(files.length === 0 ? ["변경 없음"] : []),
		...(checks.isBroken ? ["구문 오류"] : []),
		...(usage !== undefined && usage.outside.length > 0 ? ["폴더 밖 접근"] : []),
		...(request.run.version !== version_none && findSkillDir({runDir, workDir: request.run.workDir}) === undefined
			? ["읽은 파일 확인 불가"]
			: []),
	];
	const score: RunScore = {
		id: request.run.id,
		task: request.run.task,
		version: request.run.version,
		commit: request.run.commit,
		check: checks.counted,
		other: checks.other,
		rejected: [],
		usage,
		conventionTokens: Math.round((usage?.conventionChars ?? 0) * token_per_char),
		flags,
	};

	if (request.params.review === "none" || files.length === 0) return {score: {...score, review: files.length === 0 ? [] : undefined}};

	const rules = await readReviewRules(skills);
	const change = {files, added, counted: checks.counted, rules};
	const prompt = buildReviewPrompt(rules, files, checks.counted);
	const ask = {prompt, model: request.params.reviewModel, schema: review_schema};
	const answerFile = `review-answer-${hashRequest(ask)}.json`;
	const reply = await readReview({
		promptPath: path.join(runDir, "review-prompt.md"),
		answerPath: path.join(runDir, answerFile),
		request: ask,
		params: request.params,
	});
	if (reply === undefined) return {score: {...score, answerFile}, change};

	try {
		const reviewed = parseReviewAnswer({answer: reply.answer, rules, added});
		const first = dropCounted({reviewed: reviewed.findings, counted: checks.counted, rules});

		const misplaced = reviewed.rejected.map((item) => readRuleId(JSON.parse(item)?.rule));
		const named = [...reviewed.findings.map((finding) => finding.rule ?? ""), ...misplaced];

		return {score: {...score, answerFile, first, reviewCostUsd: reply.costUsd}, change: {...change, named}};
	} catch {
		await rename(path.join(runDir, answerFile), path.join(runDir, answerFile + failed_suffix));

		return {score: {...score, answerFile, reviewCostUsd: reply.costUsd, flags: [...flags, "리뷰 답 해석 실패"]}, change};
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행의 판정 결과
//
// verdict   검사와 겹친 위반을 제외하기 전의 판정 위반입니다.
// rejected  판정의 답에서 이 실행에 맞지 않아 세지 않은 곳입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ApplyVerdictParams {
	score: RunScore;
	change: ReviewedChange;
	verdict: Finding[];
	rejected: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정의 반영
//
// @desc  검사와 겹친 위반을 제외한 판정의 위반과, 버린 곳과 겹침의 표시를 더해 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const applyVerdict = (request: ApplyVerdictParams): RunScore => {
	const findings = dropCounted({reviewed: request.verdict, counted: request.change.counted, rules: request.change.rules});
	const overlaps = findings.filter((finding) =>
		request.change.counted.some(
			(other) => other.rule === undefined && other.skill === finding.skill && other.file === finding.file && other.line === finding.line,
		),
	);
	const notes = [
		...(request.rejected.length === 0 ? [] : [`리뷰 항목 ${request.rejected.length}개 버림`]),
		...(overlaps.length === 0 ? [] : [`겹침 의심 ${overlaps.length}개`]),
	];

	return {...request.score, review: findings, rejected: request.rejected, flags: [...request.score.flags, ...notes]};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제를 판정하는 입력
//
// runs   과제 하나의 실행입니다.
// named  시험의 어느 실행에서든 첫 리뷰가 지적한 규칙입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface JudgeTaskParams {
	task: string;
	runs: ScoredRun[];
	named: Set<string>;
	params: ScoreTrialParams;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제의 판정
//
// @desc        지적된 규칙 가운데 과제의 스킬에 있는 것으로, 과제의 모든 실행을 한 번에 판정하여 점수를 반환합니다.
// @constraint  판정 요청의 변경은 판과 상관없는 실행 이름의 차례로 적습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const judgeTask = async (request: JudgeTaskParams): Promise<RunScore[]> => {
	const scores = request.runs.map((run) => run.score);
	const reviewed = request.runs
		.flatMap((run) => (run.change === undefined ? [] : [{score: run.score, change: run.change}]))
		.toSorted((left, right) => left.score.id.localeCompare(right.score.id));
	if (reviewed.length === 0) return scores;

	const merge = (judged: RunScore[]) => scores.map((score) => judged.find((item) => item.id === score.id) ?? score);
	const taskRules = new Map(reviewed.flatMap((run) => run.change.rules.map((rule) => [rule.id, rule] as const)));
	const rules = [...taskRules.values()].filter((rule) => request.named.has(rule.id));
	if (rules.length === 0) return merge(reviewed.map((run) => applyVerdict({...run, verdict: [], rejected: []})));

	const changes = reviewed.map((run) => run.change);
	const ask = {prompt: buildVerdictPrompt({rules, changes}), model: request.params.reviewModel, schema: verdict_schema};
	const verdictFile = `${verdict_folder}/${request.task}-${hashRequest(ask)}.json`;
	const answerPath = path.join(request.params.outDir, verdictFile);
	await mkdir(path.join(request.params.outDir, verdict_folder), {recursive: true});
	const reply = await readReview({
		promptPath: path.join(request.params.outDir, verdict_folder, `${request.task}.md`),
		answerPath,
		request: ask,
		params: request.params,
	});
	if (reply === undefined) return merge(reviewed.map((run) => ({...run.score, verdictFile})));

	const costShare = reply.costUsd === undefined ? undefined : reply.costUsd / reviewed.length;
	const priced = reviewed.map((run) => {
		const cost = costShare === undefined ? run.score.reviewCostUsd : (run.score.reviewCostUsd ?? 0) + costShare;

		return {...run, score: {...run.score, verdictFile, reviewCostUsd: cost}};
	});

	try {
		const answer = parseVerdictAnswer({answer: reply.answer, rules, changes});

		return merge(
			priced.map((run, index) => applyVerdict({...run, verdict: answer[index]?.findings ?? [], rejected: answer[index]?.rejected ?? []})),
		);
	} catch {
		await rename(answerPath, answerPath + failed_suffix);

		return merge(priced.map((run) => ({...run.score, flags: [...run.score.flags, "리뷰 답 해석 실패"]})));
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시험의 채점
//
// @desc     실행마다 검사와 첫 리뷰를 한 후 과제마다 판정하여, `score.json`에 저장하고 반환합니다.
// @caution  첫 리뷰의 답이 하나라도 없으면 판정할 규칙이 빠지므로, 아무 과제도 판정하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const scoreTrial = async (params: ScoreTrialParams): Promise<RunScore[]> => {
	const scored: ScoredRun[] = [];

	for (const run of params.trial.runs) scored.push(await scoreRun({run, params}));

	const isPending = scored.some((run) => run.change !== undefined && run.change.named === undefined);
	const named = new Set(scored.flatMap((run) => run.change?.named ?? []));
	const tasks = [...new Set(scored.map((run) => run.score.task))];
	const judged: RunScore[] = [];

	for (const task of isPending ? [] : tasks) {
		judged.push(...(await judgeTask({task, runs: scored.filter((run) => run.score.task === task), named, params})));
	}

	const scores = scored.map((run) => judged.find((score) => score.id === run.score.id) ?? run.score);

	await writeFile(path.join(params.outDir, "score.json"), `${JSON.stringify(scores, undefined, "\t")}\n`, "utf8");

	return scores;
};
