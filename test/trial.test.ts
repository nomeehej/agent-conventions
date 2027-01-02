import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {appendFile, mkdtemp, readdir, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import test, {after} from "node:test";

import {packagePaths} from "../src/config.js";
import {version_current, version_none} from "../src/trial/_constant/version.js";
import {parseCheckOutput, runChecks, selectSkills} from "../src/trial/checks.js";
import {parseDiff, readAddedLines} from "../src/trial/diff.js";
import {prepareTrial, readTasks} from "../src/trial/prepare.js";
import {mergeScores, renderReport} from "../src/trial/report.js";
import {parseReviewAnswer} from "../src/trial/review.js";
import {scoreTrial} from "../src/trial/score.js";
import type {RunScore} from "../src/trial/score.js";
import {readSession} from "../src/trial/session.js";
import type {Trial, TrialTask} from "../src/trial/types.js";

const madeDirs: string[] = [];

after(async () => {
	for (const dir of madeDirs) await rm(dir, {recursive: true, force: true});
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 임시 시험의 생성
//
// @desc  임시 결과 폴더에 작업 폴더를 만들며, 테스트가 끝나면 두 폴더를 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface PrepareParams {
	versions: string[];
	tasks: TrialTask[];
}

const prepare = async (params: PrepareParams): Promise<{trial: Trial; outDir: string}> => {
	const outDir = await mkdtemp(path.join(tmpdir(), "trial-test-"));
	const trial = await prepareTrial({versions: params.versions, tasks: params.tasks, repeat: 1, outDir});
	madeDirs.push(outDir, ...trial.runs.map((run) => run.workDir));

	return {trial, outDir};
};

const findTask = async (name: string): Promise<TrialTask> => {
	const task = (await readTasks()).find((item) => item.name === name);
	assert.ok(task);

	return task;
};

test("the files of every task pass every check of its skills", async () => {
	const tasks = await readTasks();
	const made = await prepare({versions: [version_none], tasks});

	assert.deepEqual(
		tasks.map((task) => task.name),
		["component", "form", "function", "large", "route", "style", "test", "write"],
	);

	for (const run of made.trial.runs) {
		const before = path.join(made.outDir, "run", run.id, "before");
		const files = (await readdir(path.join(before, "src"), {recursive: true, withFileTypes: true}))
			.filter((entry) => entry.isFile())
			.map((entry) => path.relative(before, path.join(entry.parentPath, entry.name)));
		const everyLine = new Set(Array.from({length: 2000}, (_, index) => index + 1));
		const added = new Map(files.map((file) => [file, everyLine]));
		const result = runChecks({beforeDir: before, afterDir: before, skills: selectSkills({taskSkills: run.skills, files}), added});

		assert.deepEqual(result.counted, [], run.task);
	}
});

test("every module that a task file imports by path is among the files of the task", async () => {
	for (const task of await readTasks()) {
		const names = (await readdir(task.files, {recursive: true})).map((name) => name.split(path.sep).join("/"));
		const sources = names.filter((name) => /\.tsx?$/.test(name));

		for (const name of sources) {
			const source = await readFile(path.join(task.files, name), "utf8");
			const targets = [...source.matchAll(/(?:from\s+|import\s+)"((?:@\/|\.\.?\/)[^"]+)"/g)].map((match) => match[1] ?? "");
			const missing = targets.filter((target) => {
				const base = target.startsWith("@/") ? `src/${target.slice(2)}` : path.posix.join(path.posix.dirname(name), target);
				const stem = base.replace(/\.js$/, "");

				return !["", ".ts", ".tsx", "/index.ts"].some((ending) => names.includes(base + ending) || names.includes(stem + ending));
			});

			assert.deepEqual(missing, [], `${task.name}/${name}`);
		}
	}
});

test("prepare gives each version its own folder outside the repository, with the skills of that version only", async () => {
	const made = await prepare({versions: [version_none, version_current, "HEAD"], tasks: [await findTask("function")]});
	const [none, current, head] = made.trial.runs;
	assert.ok(none && current && head);

	assert.equal(existsSync(path.join(none.workDir, ".claude")), false);
	assert.equal(existsSync(path.join(none.workDir, "AGENTS.md")), false);
	assert.equal(existsSync(path.join(current.workDir, ".claude/skills/typescript/SKILL.md")), true);
	assert.equal(existsSync(path.join(current.workDir, "AGENTS.md")), true);
	assert.equal(existsSync(path.join(head.workDir, ".claude/skills/check-kit")), true);
	assert.match(head.commit ?? "", /^[0-9a-f]{7,}$/);

	for (const run of made.trial.runs) {
		assert.equal(path.relative(packagePaths.repoDir, run.workDir).startsWith(".."), true);
		assert.equal(run.workDir.includes(run.id), false);
		assert.equal(existsSync(path.join(run.workDir, ".git")), false);
		assert.equal(existsSync(path.join(run.workDir, "src/page/loans/_function/calculate-overdue-days.ts")), true);
		assert.equal(existsSync(path.join(made.outDir, "run", run.id, "before", ".claude")), false);
	}
});

test("prepare refuses a result folder inside the repository", async () => {
	const outDir = path.join(packagePaths.repoDir, ".trial-test-out");
	madeDirs.push(outDir);

	await assert.rejects(prepareTrial({versions: [version_none], tasks: [], repeat: 1, outDir}), /저장소 밖/);
});

test("the diff gives the numbers of the added lines, even for lines that look like diff headers", () => {
	const diff = [
		"diff --git a/before/src/a.ts b/after/src/a.ts",
		"index 1111111..2222222 100644",
		"--- a/before/src/a.ts",
		"+++ b/after/src/a.ts",
		"@@ -1,3 +1,4 @@",
		" const a = 1;",
		"--- old",
		"+++ count;",
		"+diff --git a/x b/x",
		" const b = 2;",
		"diff --git a/before/src/gone.ts b/before/src/gone.ts",
		"--- a/before/src/gone.ts",
		"+++ /dev/null",
		"@@ -1 +0,0 @@",
		"-const c = 3;",
		"",
	].join("\n");

	assert.deepEqual([...readAddedLines(parseDiff(diff))], [["src/a.ts", new Set([2, 3])]]);
});

test("the check output is read in both forms, and only for the files that were checked", () => {
	const output = [
		"src/a.ts:3 조건과 본문을 한 줄에 둡니다: if (a)",
		"src/a.ts:7 3.7 let을 다시 대입하지 않습니다 (skill/typescript/rules/03-07-a.md)",
		"src/price.ts:1 예제 줄",
		"파일 1개, 위반 2개",
	].join("\n");
	const findings = parseCheckOutput({output, skill: "typescript", files: ["src/a.ts"]});

	assert.deepEqual(
		findings.map((finding) => [finding.rule, finding.line]),
		[
			[undefined, 3],
			["typescript 3.7", 7],
		],
	);
	assert.throws(() => parseCheckOutput({output: "파일 1개, 위반 1개", skill: "typescript", files: ["src/a.ts"]}), /읽지 못했습니다/);
});

test("the review answer keeps each rule, file and line once, and drops what does not fit the change", () => {
	const valid = {rule: "typescript 4.3", file: "src/a.ts", line: 2, why: "w"};
	const answer = `\`\`\`json\n${JSON.stringify({
		violations: [valid, valid, {...valid, rule: "typescript 99.9"}, {...valid, line: 1}, {...valid, file: "src/b.ts"}],
	})}\n\`\`\``;
	const result = parseReviewAnswer({answer, rules: [{id: "typescript 4.3", text: "t"}], added: new Map([["src/a.ts", new Set([2])]])});

	assert.deepEqual(
		result.findings.map((finding) => [finding.rule, finding.file, finding.line]),
		[["typescript 4.3", "src/a.ts", 2]],
	);
	assert.equal(result.rejected.length, 3);
	assert.throws(() => parseReviewAnswer({answer: "no", rules: [], added: new Map()}));
});

test("score counts only what the run added, and reads a saved review answer in its own column", async () => {
	const made = await prepare({versions: [version_none], tasks: [await findTask("function")]});
	const [run] = made.trial.runs;
	assert.ok(run);

	const file = "src/page/loans/_function/calculate-overdue-days.ts";
	const runDir = path.join(made.outDir, "run", run.id);
	const original = await readFile(path.join(run.workDir, file), "utf8");
	const standing = `${original}\nexport const old_value = 1;\n`;
	const added = standing.split("\n").length + 1;
	await writeFile(path.join(runDir, "before", file), standing, "utf8");
	await writeFile(path.join(run.workDir, file), standing, "utf8");
	await appendFile(path.join(run.workDir, file), "\nexport const new_value = 2;\n", "utf8");

	const first = await scoreTrial({outDir: made.outDir, trial: made.trial, review: "file", reviewModel: "opus", isAgain: false});

	assert.deepEqual(
		first[0]?.check.map((finding) => [finding.rule, finding.line]),
		[
			["typescript 2.2", added],
			["comment 1.3", added],
		],
	);
	assert.equal(
		first[0]?.other.some((finding) => finding.line === added - 2),
		true,
	);
	assert.equal(first[0]?.review, undefined);
	assert.deepEqual(first[0]?.flags, ["실행 기록 없음"]);

	const prompt = await readFile(path.join(runDir, "review-prompt.md"), "utf8");
	assert.equal(prompt.includes(run.id), false);
	assert.equal(prompt.includes(run.workDir), false);
	assert.equal(prompt.includes("export const new_value = 2;"), true);

	const item = {file, line: added, why: "w"};
	const answerPath = path.join(runDir, first[0]?.answerFile ?? "");
	await writeFile(
		answerPath,
		JSON.stringify({
			violations: [
				{...item, rule: "typescript 2.1"},
				{...item, rule: "typescript 2.1", line: added - 2},
			],
		}),
		"utf8",
	);
	const second = await scoreTrial({outDir: made.outDir, trial: made.trial, review: "file", reviewModel: "opus", isAgain: false});

	assert.equal(second[0]?.check.length, 2);
	assert.deepEqual(
		second[0]?.review?.map((finding) => finding.rule),
		["typescript 2.1"],
	);
	assert.equal(second[0]?.rejected.length, 1);

	await appendFile(path.join(run.workDir, file), "\nexport const third_value = 3;\n", "utf8");
	const third = await scoreTrial({outDir: made.outDir, trial: made.trial, review: "file", reviewModel: "opus", isAgain: false});

	assert.equal(third[0]?.review, undefined);
	assert.notEqual(third[0]?.answerFile, first[0]?.answerFile);
	assert.equal(existsSync(answerPath), true);
});

test("the session record gives the tokens, the convention text it read, and the calls outside the folder", () => {
	const work = "/work";
	const call = (use: {id: string; name: string; input: object}) => ({type: "tool_use", ...use});
	const reply = (output: {id: string; content: string}) => ({type: "tool_result", tool_use_id: output.id, content: output.content});
	const usage = {input_tokens: 1, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5};
	const events = [
		{
			type: "assistant",
			message: {id: "m1", usage, content: [call({id: "1", name: "Read", input: {file_path: "/work/.claude/skills/react/SKILL.md"}})]},
		},
		{
			type: "assistant",
			message: {id: "m1", usage, content: [call({id: "2", name: "Bash", input: {command: "node .claude/skills/react/check.ts src"}})]},
		},
		{type: "assistant", message: {id: "m2", usage, content: [call({id: "3", name: "Read", input: {file_path: "/work/src/a.ts"}})]}},
		{
			type: "assistant",
			message: {id: "m2", usage, content: [call({id: "4", name: "Bash", input: {command: "cat /etc/hosts ../x > /dev/null"}})]},
		},
		{
			type: "user",
			message: {
				content: [reply({id: "1", content: "12345"}), reply({id: "2", content: "check output"}), reply({id: "3", content: "source"})],
			},
		},
		{type: "user", message: {content: [{type: "text", text: "Base directory for this skill: x"}]}},
	];
	const transcript = readSession({source: events.map((event) => JSON.stringify(event)).join("\n"), workDir: work});

	assert.equal(transcript.input, 222);
	assert.equal(transcript.output, 10);
	assert.deepEqual([transcript.turns, transcript.checkRuns], [2, 1]);
	assert.deepEqual(transcript.conventionFiles, [
		{file: "react/SKILL.md", chars: "12345".length},
		{file: "x/SKILL.md", chars: "Base directory for this skill: x".length},
	]);
	assert.equal(transcript.conventionChars, "12345".length + "Base directory for this skill: x".length);
	assert.deepEqual(transcript.outside, ["Bash /etc/hosts", "Bash ../x"]);

	const result = {
		type: "result",
		subtype: "success",
		total_cost_usd: 0.5,
		modelUsage: {a: {inputTokens: 1, cacheCreationInputTokens: 2, cacheReadInputTokens: 3, outputTokens: 4}},
	};
	const stream = readSession({source: [...events, result].map((event) => JSON.stringify(event)).join("\n"), workDir: work});

	assert.deepEqual([stream.input, stream.output, stream.costUsd, stream.isFinished], [6, 4, 0.5, true]);
});

test("a shell read is found by its lines, and the run counts its turns and check runs", () => {
	const write = (name: string) => Array.from({length: 4}, (_value, index) => `${name} rule line ${index} that is long enough`);
	const skillFiles = new Map([
		["react/rules/01-01-a.md", write("first")],
		["react/rules/01-02-b.md", write("second")],
		["typescript/check.mjs", write("check")],
	]);
	const commands = [
		'for f in .claude/skills/react/rules/*; do cat "$f"; done',
		"node .claude/skills/typescript/check.mjs src && node .claude/skills/css/check.ts src",
		"cat src/copy.ts",
	];
	const shown = [...write("first"), ...write("second")].join("\n");
	const outputs = [shown, "파일 1개, 위반 0개", shown];
	const events = commands.flatMap((command, index) => [
		{type: "assistant", message: {id: `m${index}`, content: [{type: "tool_use", id: String(index), name: "Bash", input: {command}}]}},
		{type: "user", message: {content: [{type: "tool_result", tool_use_id: String(index), content: outputs[index]}]}},
	]);
	const usage = readSession({source: events.map((event) => JSON.stringify(event)).join("\n"), workDir: "/work", skillFiles});
	const chars = (name: string) => write(name).join("\n").length + 1;

	assert.deepEqual(usage.conventionFiles, [
		{file: "react/rules/01-01-a.md", chars: chars("first")},
		{file: "react/rules/01-02-b.md", chars: chars("second")},
	]);
	assert.equal(usage.conventionChars, shown.length);
	assert.deepEqual([usage.turns, usage.checkRuns], [3, 2]);
});

test("a relative path follows the folder that the shell moved to, and a denied call reads nothing", () => {
	const call = (use: {id: string; command: string}) => ({type: "tool_use", id: use.id, name: "Bash", input: {command: use.command}});
	const reply = (output: {id: string; content: string}) => ({type: "tool_result", tool_use_id: output.id, content: output.content});
	const events = [
		{type: "assistant", message: {content: [call({id: "1", command: "cd /work/.claude/skills/react/rules && ls ../../../../src"})]}},
		{type: "user", message: {content: [reply({id: "1", content: "12"})]}},
		{type: "assistant", message: {content: [call({id: "2", command: "cat 07-01.md ../../../../../x"})]}},
		{type: "user", message: {content: [reply({id: "2", content: "345"})]}},
		{type: "assistant", message: {content: [call({id: "3", command: "cat /etc/hosts .claude/skills/a.md"})]}},
		{type: "system", subtype: "permission_denied", tool_use_id: "3"},
		{type: "user", message: {content: [reply({id: "3", content: "denied"})]}},
		{type: "assistant", message: {content: [call({id: "4", command: "cd /work && ls"})]}},
		{type: "system", subtype: "permission_denied", tool_use_id: "4"},
		{type: "assistant", message: {content: [call({id: "5", command: "cat 07-02.md"})]}},
		{type: "user", message: {content: [reply({id: "5", content: "6"})]}},
	];
	const usage = readSession({source: events.map((event) => JSON.stringify(event)).join("\n"), workDir: "/work"});

	assert.equal(usage.conventionChars, "12".length + "345".length + "6".length);
	assert.deepEqual(usage.outside, ["Bash ../../../../../x"]);
});

test("a fault that the run made in a box counts, although the check names the unchanged first line of the box", async () => {
	const made = await prepare({versions: [version_none], tasks: [await findTask("function")]});
	const [run] = made.trial.runs;
	assert.ok(run);

	const file = "src/page/loans/_function/calculate-overdue-days.ts";
	const source = await readFile(path.join(run.workDir, file), "utf8");
	await writeFile(path.join(run.workDir, file), source.replace(/^(\/\/ @desc .*)$/m, "$1\n//        이어 적은 줄입니다."), "utf8");

	const [score] = await scoreTrial({outDir: made.outDir, trial: made.trial, review: "none", reviewModel: "opus", isAgain: false});

	assert.equal(score?.check.length, 1);
	assert.deepEqual(score?.other, []);
});

test("a change that only deletes a box is counted as a fault of the run", async () => {
	const made = await prepare({versions: [version_none], tasks: [await findTask("function")]});
	const [run] = made.trial.runs;
	assert.ok(run);

	const file = "src/page/loans/_function/calculate-overdue-days.ts";
	const source = await readFile(path.join(run.workDir, file), "utf8");
	await writeFile(
		path.join(run.workDir, file),
		source.replace(/\n\/\/ -+\n\/\/ 연체 일수 계산\n[\s\S]*?\/\/ -+(?=\nexport const)/, ""),
		"utf8",
	);

	const [score] = await scoreTrial({outDir: made.outDir, trial: made.trial, review: "none", reviewModel: "opus", isAgain: false});

	assert.equal((score?.check.length ?? 0) > 0, true);
	assert.equal(score?.flags.includes("변경 없음"), false);
});

test("a cut-off run is not finished, and a subagent that reads from the parent folder is flagged", () => {
	const usage = {input_tokens: 1, output_tokens: 1};
	const call = (use: {id: string; name: string; input: object}) => ({type: "tool_use", ...use});
	const cut = [
		{type: "system", subtype: "init"},
		{type: "assistant", message: {id: "m", usage, content: []}},
	];
	const parent = [
		{type: "assistant", cwd: "/repo", message: {id: "m", usage, content: [call({id: "1", name: "Grep", input: {pattern: "a"}})]}},
		{type: "assistant", cwd: "/repo", message: {id: "m", usage, content: [call({id: "2", name: "Bash", input: {command: "ls skill"}})]}},
		{type: "user", message: {content: [{type: "text", text: "Base directory for this skill: /repo/skill/typescript\n\n# x"}]}},
	];
	const read = (events: object[]) => readSession({source: events.map((event) => JSON.stringify(event)).join("\n"), workDir: "/work"});

	assert.equal(read(cut).isFinished, false);
	assert.deepEqual(read(parent).outside, ["Grep /repo", "Bash cwd /repo", "Skill /repo/skill/typescript"]);
});

test("a rule written in another form is still read in the review answer", () => {
	const item = {file: "src/a.ts", line: 2, why: "w"};
	const result = parseReviewAnswer({
		answer: {
			violations: [
				{...item, rule: "typescript 04-05"},
				{...item, rule: "typescript-4.3 객체"},
				{...item, rule: "4.3"},
			],
		},
		rules: [
			{id: "typescript 4.3", text: "t"},
			{id: "typescript 4.5", text: "t"},
		],
		added: new Map([["src/a.ts", new Set([2])]]),
	});

	assert.deepEqual(
		result.findings.map((finding) => finding.rule),
		["typescript 4.5", "typescript 4.3"],
	);
	assert.equal(result.rejected.length, 1);
});

test("the table keeps the two kinds of findings apart and leaves failed runs out of the means", () => {
	const finding = {skill: "css", file: "a.css", line: 1, message: "m"};
	const conventionFiles = ["react/SKILL.md", "react/rules/01-01.md"].map((file) => ({file, chars: 1}));
	const usage = {input: 1000, output: 100, turns: 4, conventionChars: 0, conventionFiles, checkRuns: 1, outside: [], isFinished: true};
	const base: RunScore = {
		id: "a",
		task: "style",
		version: "none",
		check: [finding],
		review: [1, 2].map((line) => ({...finding, line, rule: "css 4.1"})),
		other: [],
		rejected: [],
		usage,
		conventionTokens: 0,
		flags: [],
	};
	const failed: RunScore = {...base, id: "b", check: [], review: [], flags: ["실행 실패"]};
	const report = renderReport([base, failed, {...base, id: "c", task: "test"}]);

	assert.match(report, /\| 리뷰 위반 \| 어긴 규칙 \|/);
	assert.match(report, /\| none \| style \| 1\/2 \| 1 \| 2 \| 2 \| 1,000 \| 100 \| 4 \| 0 \| 1 \| 1 \| - \| - \| 실행 실패 \|/);
	assert.match(report, /\| none \| 과제 합계 \| 3 \| 2 \| 4 \| 4 \| 2,000 \| 200 \| 8 \| 0 \| 2 \| 2 \|/);
});

test("check output, box edges, and lines that the task files hold are not read as convention files", () => {
	const edge = `// ${"-".repeat(137)}`;
	const example = [edge, "// 제목", "//"];
	const shared = Array.from({length: 4}, (_value, index) => `const shared_value_${index} = "that the task file also holds";`);
	const skillFiles = new Map([
		["comment/rules/02-01-a.md", example],
		["server/rules/01-01-b.md", shared],
	]);
	const commands = [
		"cat .claude/skills/comment/note.txt",
		"for s in comment; do node .claude/skills/$s/check.ts src; done",
		"(timeout 60 node .claude/skills/css/check.mjs src); node src/healthcheck.ts",
		"cat .claude/skills/server/note.txt src/app.ts",
	];
	const outputs = [example.join("\n"), shared.join("\n"), "", shared.join("\n")];
	const events = commands.flatMap((command, index) => [
		{type: "assistant", message: {id: `m${index}`, content: [{type: "tool_use", id: String(index), name: "Bash", input: {command}}]}},
		{type: "user", message: {content: [{type: "tool_result", tool_use_id: String(index), content: outputs[index]}]}},
	]);
	const source = events.map((event) => JSON.stringify(event)).join("\n");
	const usage = readSession({source, workDir: "/work", skillFiles, sources: [shared.join("\n")]});

	assert.deepEqual(usage.conventionFiles, []);
	assert.equal(usage.checkRuns, 2);
});

test("a later result folder replaces the runs of the same version and task, and keeps the order", () => {
	const score = (run: {id: string; task: string}): RunScore => ({
		...run,
		version: "none",
		check: [],
		other: [],
		rejected: [],
		conventionTokens: 0,
		flags: [],
	});
	const first = [score({id: "a", task: "large"}), score({id: "b", task: "route"})];
	const again = [score({id: "c", task: "large"}), score({id: "d", task: "large"})];

	assert.deepEqual(
		mergeScores([first, again]).map((item) => item.id),
		["c", "d", "b"],
	);
});
