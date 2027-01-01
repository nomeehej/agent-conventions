import {existsSync} from "node:fs";
import {copyFile, cp, mkdir, readdir, rm} from "node:fs/promises";
import path from "node:path";

import {runCommand} from "./command.js";
import type {AddedLines} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경을 비교하는 상수
//
// setup_entry    작업 폴더를 만들 때 넣은 설정과 패키지입니다. 에이전트의 변경으로 세지 않습니다.
// context_lines  리뷰에 보여 주는, 바뀐 줄 앞뒤의 줄 수입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const setup_entry = /^(?:node_modules|\.claude|\.git|AGENTS\.md|CLAUDE\.md)$/;
const context_lines = 20;
const file_boundary = /^diff --git /m;
const hunk_boundary = /^(?=@@ )/m;
const hunk_header = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
const added_file = /^\+\+\+ b\/after\/(.*?)\t?$/m;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경의 줄 하나
//
// kind  `+`는 더한 줄, `-`는 지운 줄, 공백은 그대로인 줄입니다.
// line  바꾼 뒤의 파일에서의 줄 번호입니다. 지운 줄에는 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface DiffLine {
	kind: string;
	text: string;
	line?: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 하나의 변경
//
// hunks  바뀐 줄과 앞뒤의 줄을 담은 묶음입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface FileDiff {
	file: string;
	hunks: DiffLine[][];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 묶음의 해석
//
// @desc  머리의 시작 줄 번호로, 지운 줄을 뺀 줄에 바꾼 뒤의 번호를 붙여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseHunk = (hunk: string): DiffLine[] => {
	const [header = "", ...body] = hunk.split("\n");
	const start = Number(hunk_header.exec(header)?.[1]);
	const lines = body.filter((text) => text !== "" && !text.startsWith("\\"));

	return lines.map((text, index) => {
		const kind = text.charAt(0);
		const removed = lines.slice(0, index).filter((previous) => previous.startsWith("-")).length;

		return {kind, text: text.slice(1), line: kind === "-" ? undefined : start + index - removed};
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// diff의 해석
//
// @desc        `git diff --no-index before after`의 출력을 파일마다의 줄로 나누어, 지운 파일을 제외하고 반환합니다.
// @constraint  본문의 줄은 `+`, `-`, 공백으로 시작하므로, 줄 처음의 `diff --git`과 `@@`로만 파일과 묶음을 나눕니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseDiff = (output: string): FileDiff[] =>
	output.split(file_boundary).flatMap((section) => {
		const [head = "", ...hunks] = section.split(hunk_boundary);
		const path = added_file.exec(head)?.[1];

		return path === undefined ? [] : [{file: path, hunks: hunks.map(parseHunk)}];
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 더하거나 바꾼 줄의 조회
//
// @desc  파일마다 `+`인 줄의 번호를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readAddedLines = (files: FileDiff[]): AddedLines =>
	new Map(
		files.map((file) => [
			file.file,
			new Set(file.hunks.flat().flatMap((entry) => (entry.kind === "+" && entry.line !== undefined ? [entry.line] : []))),
		]),
	);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경을 수집하는 입력
//
// runDir   실행의 결과 폴더입니다.
// workDir  에이전트가 작업한 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CollectDiffParams {
	runDir: string;
	workDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 작업 폴더의 복사
//
// @desc  작업 폴더에서 설정을 뺀 파일로 `after/`를 새로 만듭니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const copyWork = async (params: {workDir: string; afterDir: string}): Promise<void> => {
	await rm(params.afterDir, {recursive: true, force: true});
	await mkdir(params.afterDir, {recursive: true});

	const entries = (await readdir(params.workDir)).filter((name) => !setup_entry.test(name));

	for (const name of entries) await cp(path.join(params.workDir, name), path.join(params.afterDir, name), {recursive: true});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 변경의 수집
//
// @desc     작업 폴더를 `after/`에 복사하고 `before/`와 비교하며, 작업 폴더가 없으면 남아 있는 `after/`를 비교합니다.
// @caution  검사와 리뷰가 같은 설정을 읽도록, 비교한 뒤에 에이전트가 바꾼 `biome.json`을 원본으로 되돌립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const collectDiff = async (params: CollectDiffParams): Promise<FileDiff[]> => {
	const afterDir = path.join(params.runDir, "after");
	const hasWork = existsSync(params.workDir);
	if (!hasWork && !existsSync(afterDir)) throw new Error(`작업 폴더가 없습니다: ${params.workDir}`);

	if (hasWork) await copyWork({workDir: params.workDir, afterDir});

	const args = [
		"-c",
		"core.quotepath=false",
		"-c",
		"diff.noprefix=false",
		"-c",
		"diff.mnemonicprefix=false",
		"-c",
		"diff.suppressBlankEmpty=false",
		"diff",
		"--no-index",
		"--no-renames",
		"--no-ext-diff",
		"--no-textconv",
		"--no-color",
		"--src-prefix=a/",
		"--dst-prefix=b/",
		`--unified=${context_lines}`,
		"before",
		"after",
	];
	const result = runCommand("git", args, params.runDir);
	if (result.status !== 0 && result.status !== 1) throw new Error(`변경을 비교하지 못했습니다: ${result.stderr}`);

	await copyFile(path.join(params.runDir, "before", "biome.json"), path.join(afterDir, "biome.json"));

	return parseDiff(result.stdout);
};
