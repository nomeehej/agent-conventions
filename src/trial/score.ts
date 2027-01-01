import {createHash} from "node:crypto";
import {existsSync} from "node:fs";
import {readdir, readFile, rm, writeFile} from "node:fs/promises";
import path from "node:path";

import {version_none} from "./_constant/version.js";
import {runChecks, selectSkills} from "./checks.js";
import {readSkillFiles} from "./conventions.js";
import {collectDiff, readAddedLines} from "./diff.js";
import {askReviewer, buildReviewPrompt, dropCounted, parseReviewAnswer, readReviewRules} from "./review.js";
import type {ReviewReply} from "./review.js";
import {readSession} from "./session.js";
import type {Finding, RunUsage, Trial, TrialRun} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 채점의 상수
//
// token_per_char     컨벤션 파일의 글자 수에 곱해 토큰을 추정하는 값입니다. 이 저장소의 `SKILL.md`를 sonnet에 보내 잰 값입니다.
// record_files       실행 기록의 파일입니다. 사람이 복사한 subagent의 기록이 `run`의 기록보다 앞섭니다.
// answer_hash_chars  리뷰의 답 파일 이름에 붙이는, 모델과 요청의 해시 글자 수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const token_per_char = 0.854;
const record_files = ["transcript.jsonl", "stream.jsonl"];
const answer_hash_chars = 8;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰하는 방법
//
// @desc  claude는 `claude -p`를 실행하고, file은 저장한 답만 읽으며, none은 리뷰하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type ReviewMode = "claude" | "file" | "none";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 하나의 점수
//
// check       검사가 센, 실행이 만든 위반입니다.
// review      검사와 겹치지 않는 리뷰의 위반입니다. 리뷰하지 않은 경우에는 없습니다.
// other       검사가 찾았지만 바꾸기 전부터 있던 위반이며, 세지 않습니다.
// rejected    리뷰의 답에서 규칙, 파일, 줄이 맞지 않아 세지 않은 항목입니다.
// usage       실행의 사용량입니다. 실행 기록이 없는 경우에는 없습니다.
// answerFile  실행 폴더의 리뷰 답 파일 이름입니다.
// flags       위반 수를 그대로 비교하면 안 되는 이유입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RunScore {
	id: string;
	task: string;
	version: string;
	commit?: string;
	check: Finding[];
	review?: Finding[];
	other: Finding[];
	rejected: string[];
	usage?: RunUsage;
	conventionTokens: number;
	reviewCostUsd?: number;
	answerFile?: string;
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
// prompt      이번 채점의 리뷰 요청입니다.
// answerFile  그 요청의 답을 저장하는 파일 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ReadReviewParams {
	runDir: string;
	prompt: string;
	answerFile: string;
	params: ScoreTrialParams;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 리뷰의 답 조회
//
// @desc     같은 모델과 요청의 저장한 답이 있으면 그 답을, 없으면 리뷰 모델의 답을 저장하고 반환합니다.
// @caution  비용을 낸 답은 삭제하지 않으며, 답을 얻지 못한 경우에는 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readReview = async (request: ReadReviewParams): Promise<ReviewReply | undefined> => {
	const promptPath = path.join(request.runDir, "review-prompt.md");
	const answerPath = path.join(request.runDir, request.answerFile);

	await writeFile(promptPath, request.prompt, "utf8");

	const saved = request.params.isAgain ? "" : await readFile(answerPath, "utf8").catch(() => "");
	if (saved !== "") return {answer: saved};
	if (request.params.review !== "claude") return undefined;

	const reply = await askReviewer({prompt: request.prompt, model: request.params.reviewModel});
	const text = typeof reply.answer === "string" ? reply.answer : JSON.stringify(reply.answer, undefined, "\t");
	await writeFile(answerPath, text, "utf8");

	return reply;
};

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
// @desc        변경을 비교하여 검사와 리뷰의 위반, 토큰, 주의할 표시를 반환합니다.
// @constraint  검사의 위반과 리뷰의 위반은 합치지 않고 따로 반환합니다.
// @caution     저장한 리뷰의 답은 요청이 같은 경우에만 사용하며, 작업 폴더가 바뀌면 다시 묻습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const scoreRun = async (request: ScoreRunParams): Promise<RunScore> => {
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

	if (request.params.review === "none" || files.length === 0) return {...score, review: files.length === 0 ? [] : undefined};

	const rules = await readReviewRules(skills);
	const prompt = buildReviewPrompt(rules, files, checks.counted);
	const hash = createHash("sha256").update(`${request.params.reviewModel}\n${prompt}`).digest("hex").slice(0, answer_hash_chars);
	const answerFile = `review-answer-${hash}.json`;
	const reply = await readReview({runDir, answerFile, prompt, params: request.params});
	if (reply === undefined) return {...score, answerFile};

	try {
		const reviewed = parseReviewAnswer({answer: reply.answer, rules, added});
		const findings = dropCounted({reviewed: reviewed.findings, counted: checks.counted, rules});
		const overlaps = findings.filter((finding) =>
			checks.counted.some(
				(other) => other.rule === undefined && other.skill === finding.skill && other.file === finding.file && other.line === finding.line,
			),
		);
		const notes = [
			...(reviewed.rejected.length === 0 ? [] : [`리뷰 항목 ${reviewed.rejected.length}개 버림`]),
			...(overlaps.length === 0 ? [] : [`겹침 의심 ${overlaps.length}개`]),
		];

		return {...score, answerFile, review: findings, rejected: reviewed.rejected, reviewCostUsd: reply.costUsd, flags: [...flags, ...notes]};
	} catch {
		await rm(path.join(runDir, answerFile), {force: true});

		return {...score, answerFile, reviewCostUsd: reply.costUsd, flags: [...flags, "리뷰 답 해석 실패"]};
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 시험의 채점
//
// @desc  실행마다 채점하여 `score.json`에 저장하고 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const scoreTrial = async (params: ScoreTrialParams): Promise<RunScore[]> => {
	const scores: RunScore[] = [];

	for (const run of params.trial.runs) scores.push(await scoreRun({run, params}));

	await writeFile(path.join(params.outDir, "score.json"), `${JSON.stringify(scores, undefined, "\t")}\n`, "utf8");

	return scores;
};
