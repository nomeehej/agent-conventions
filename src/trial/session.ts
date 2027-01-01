import {existsSync} from "node:fs";
import path from "node:path";

import {findConventionFiles, mergeFiles} from "./conventions.js";
import type {ConventionFile} from "./conventions.js";
import type {RunUsage} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록을 읽는 상수
//
// skill_folder   작업 폴더에서 스킬을 설치한 위치입니다.
// skill_preface  `Skill` 도구로 켠 스킬의 본문이 시작하는 글입니다.
// check_command  스킬의 검사를 실행한 명령이며, 옛 판의 검사는 `.mjs`입니다. 컨벤션 글을 함께 읽지 않으면 그 출력은 세지 않습니다.
// skill_read     컨벤션 글을 읽는 셸 명령입니다.
// saved_output   긴 출력을 세션이 저장한 파일의 경로입니다.
// folder_move    셸 명령의 `cd`와 그 대상입니다.
// path_token     셸 명령에 적힌 절대 경로, 홈 경로, 상위 경로입니다.
// input_keys     사용량에서 입력 토큰에 해당하는 키입니다. 캐시를 읽고 쓴 토큰을 포함합니다.
// model_keys     `result` 줄의 모델별 사용량에서 입력 토큰에 해당하는 키입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const skill_folder = ".claude/skills";
const skill_preface = "Base directory for this skill: ";
const check_command = /\b(?:node|tsx)\s+(?:-\S+\s+)*\S*(?<![\w-])check\.(?:ts|mjs)/;
const skill_read = /(?:^|[;&|\n]\s*)(?:cat|sed|head|tail|grep|rg|awk|nl|less)\s[^;&|\n]*(?:SKILL|\.md)\b/;
const saved_output = /\/[^\s"']*\/tool-results\/[\w.-]+/g;
const folder_move = /(?:^|[;&|(]\s*)cd\s+("[^"]*"|'[^']*'|[^\s;&|)]+)/g;
const path_token = /(?:^|[\s"'=<>])((?:~\/|\.\.(?=\/|\s|$)|\/(?![\s/]|$))[^\s"';|&<>)]*)/g;
const input_keys = ["input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"];
const model_keys = ["inputTokens", "cacheCreationInputTokens", "cacheReadInputTokens"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록의 내용 하나
//
// @desc  메시지에 담긴 글, 도구 호출, 도구 결과입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Block {
	type: string;
	text?: string;
	id?: string;
	name?: string;
	input?: Record<string, unknown>;
	content?: string | Block[];
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	tool_use_id?: string;
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	is_error?: boolean;
	cwd?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록의 줄
//
// @desc  `claude -p --output-format stream-json`의 줄과 세션 기록의 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Event {
	type: string;
	subtype?: string;
	cwd?: string;
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	tool_use_id?: string;
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	permission_denials?: {tool_use_id: string}[];
	message?: {id?: string; content?: string | Block[]; usage?: Record<string, number>};
	modelUsage?: Record<string, Record<string, number>>;
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	total_cost_usd?: number;
	// biome-ignore lint/style/useNamingConvention: Claude의 실행 기록이 정한 키입니다.
	is_error?: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록의 줄 해석
//
// @desc  JSON인 줄만 해석하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const parseEvents = (source: string): Event[] =>
	source.split("\n").flatMap((line) => {
		if (!line.startsWith("{")) return [];

		try {
			return [JSON.parse(line) as Event];
		} catch {
			return [];
		}
	});

const listBlocks = (content: string | Block[] | undefined): Block[] =>
	typeof content === "string" ? [{type: "text", text: content}] : (content ?? []);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 경로를 판정하는 입력
//
// target  폴더를 기준으로 한 경로이거나 절대 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface IsInsideParams {
	folder: string;
	target: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 폴더를 기준으로 한 상대 경로
//
// @desc     폴더에서 대상까지의 상대 경로를 반환합니다.
// @caution  macOS의 임시 폴더는 `/var`와 `/private/var`가 같은 폴더이므로, 앞의 `/private`를 제거하고 비교합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRelative = (params: IsInsideParams): string => {
	const strip = (value: string) => value.replace(/^\/private(?=\/)/, "");

	return path.relative(strip(params.folder), strip(path.resolve(params.folder, params.target)));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 폴더 안 경로의 판정
//
// @desc  대상이 폴더이거나 폴더 안에 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isInside = (params: IsInsideParams): boolean => {
	const relative = findRelative(params);

	return !(relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출 위치를 찾는 입력
//
// command  셸 명령입니다.
// folder   명령을 시작하는 폴더입니다.
// index    명령에서 위치를 찾는 글자의 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface FolderAtParams {
	command: string;
	folder: string;
	index: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 셸 명령 안의 현재 폴더
//
// @desc  명령의 해당 위치보다 앞에 있는 `cd`를 차례로 따라간 폴더를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findFolderAt = (params: FolderAtParams): string =>
	[...params.command.matchAll(folder_move)]
		.filter((move) => move.index + move[0].length <= params.index)
		.reduce((folder, move) => path.resolve(folder, (move[1] ?? "").replace(/^["']|["']$/g, "")), params.folder);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위치를 정한 도구 호출
//
// folder  호출을 시작하는 현재 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface PlacedCall {
	call: Block;
	folder: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출마다의 현재 폴더
//
// @desc        호출마다 시작하는 폴더를 붙여 반환합니다.
// @constraint  Claude Code는 셸의 `cd`를 다음 호출에 유지하며, 작업 폴더 밖으로 나간 경우에는 작업 폴더로 되돌립니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const placeCalls = (calls: Block[], workDir: string): PlacedCall[] =>
	calls.reduce<{placed: PlacedCall[]; folder: string}>(
		(state, call) => {
			const command = call.name === "Bash" ? String(call.input?.["command"] ?? "") : "";
			const folder = call.cwd ?? state.folder;
			const moved = findFolderAt({command, folder, index: command.length});

			return {placed: state.placed.concat({call, folder}), folder: isInside({folder: workDir, target: moved}) ? moved : workDir};
		},
		{placed: [], folder: workDir},
	).placed;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출이 가리키는 경로
//
// text    명령이나 입력에 적힌 글입니다.
// target  현재 폴더를 기준으로 한 절대 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Target {
	text: string;
	target: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 도구 호출이 가리키는 경로
//
// @desc  파일 도구의 경로와, 셸 명령에 적힌 절대 경로와 상위 경로를 반환하며, 경로 없이 찾은 경우에는 현재 폴더를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTargets = (placed: PlacedCall): Target[] => {
	if (placed.call.name !== "Bash") {
		const named = [placed.call.input?.["file_path"], placed.call.input?.["path"]].filter(
			(value): value is string => typeof value === "string",
		);
		const isSearch = placed.call.name === "Grep" || placed.call.name === "Glob";
		const texts = named.length === 0 && isSearch ? [placed.folder] : named;

		return texts.map((text) => ({text, target: path.resolve(placed.folder, text)}));
	}

	const command = String(placed.call.input?.["command"] ?? "");

	return [...command.matchAll(path_token)].map((match) => {
		const text = match[1] ?? "";

		return {text, target: path.resolve(findFolderAt({command, folder: placed.folder, index: match.index}), text)};
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 호출을 판정하는 입력
//
// placed  위치를 정한 도구 호출입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ConventionReadParams {
	placed: PlacedCall;
	workDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컨벤션 파일을 읽은 호출의 판정
//
// @desc  스킬 폴더의 파일을 읽거나 찾은 도구 호출이며 검사의 실행이 아닌 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isConventionRead = (params: ConventionReadParams): boolean => {
	const skillDir = path.join(params.workDir, skill_folder);

	if (params.placed.call.name === "Bash") {
		const command = String(params.placed.call.input?.["command"] ?? "");
		const moved = findFolderAt({command, folder: params.placed.folder, index: command.length});
		const isAtClaude = isInside({folder: path.dirname(skillDir), target: moved});
		const isAtSkill =
			command.includes(skill_folder) || isInside({folder: skillDir, target: moved}) || (isAtClaude && command.includes("skills/"));

		return isAtSkill && (!check_command.test(command) || skill_read.test(command));
	}

	return (
		["Read", "Grep", "Glob"].includes(params.placed.call.name ?? "") &&
		listTargets(params.placed).some((item) => isInside({folder: skillDir, target: item.target}))
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 읽은 파일을 가리는 입력
//
// placed    위치를 정한 도구 호출입니다.
// text      도구가 반환한 글입니다.
// skillDir  설치한 스킬의 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ListReadFileParams {
	placed: PlacedCall;
	text: string;
	skillDir: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// `Read` 도구로 읽은 스킬 파일
//
// @desc  `Read` 도구가 스킬 폴더의 파일을 읽은 경우, 그 파일과 읽은 글자 수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listReadFile = (params: ListReadFileParams): ConventionFile[] => {
	const target = params.placed.call.name === "Read" ? listTargets(params.placed)[0]?.target : undefined;
	if (target === undefined || !isInside({folder: params.skillDir, target})) return [];

	const file = findRelative({folder: params.skillDir, target}).split(path.sep).join("/");

	return [{file, chars: params.text.length}];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 도구 결과의 글
//
// @desc  도구 결과에 담긴 글을 이어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const joinText = (block: Block): string =>
	listBlocks(block.content)
		.map((part) => part.text ?? "")
		.join("");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록을 읽는 입력
//
// source      실행 기록의 글입니다.
// workDir     에이전트가 작업한 폴더입니다.
// skillFiles  작업 폴더에 설치한 스킬의 파일마다의 줄입니다.
// sources     실행 전부터 작업 폴더에 있던 파일의 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ReadSessionParams {
	source: string;
	workDir: string;
	skillFiles?: Map<string, string[]>;
	sources?: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 기록의 사용량과 접근
//
// @desc        토큰, 턴의 수, 읽은 컨벤션 파일, 검사 실행의 수, 작업 폴더 밖을 가리킨 호출을 반환합니다.
// @constraint  `result` 줄이 있으면 그 줄의 모델별 합계를 사용하며, 없는 세션 기록은 메시지마다의 사용량을 합칩니다.
// @caution     `result` 줄이 없는 `claude -p`의 기록은 끊긴 실행이며, 그 메시지의 출력 토큰은 실제 값이 아닙니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSession = (params: ReadSessionParams): RunUsage => {
	const events = parseEvents(params.source);
	const blocks = events.flatMap((event) => listBlocks(event.message?.content));
	const denied = new Set(
		events.flatMap((event) => [
			...(event.subtype === "permission_denied" ? [event.tool_use_id] : []),
			...(event.permission_denials ?? []).map((denial) => denial.tool_use_id),
		]),
	);
	const uses = events.flatMap((event) =>
		listBlocks(event.message?.content)
			.filter((block) => block.type === "tool_use")
			.map((block) => ({...block, cwd: event.cwd})),
	);
	const placed = placeCalls(
		uses.filter((use) => !denied.has(use.id)),
		params.workDir,
	);
	const calls = new Map(placed.map((item) => [item.call.id, item]));

	const results = blocks.filter((block) => block.type === "tool_result");
	const readResults = results.filter((block) => {
		const item = calls.get(block.tool_use_id);
		if (item === undefined || (item.call.name !== "Bash" && block.is_error === true)) return false;

		return isConventionRead({placed: item, workDir: params.workDir});
	});
	const listSaved = (blocksWithOutput: Block[]): string[] =>
		blocksWithOutput.flatMap((block) => listBlocks(block.content)).flatMap((block) => block.text?.match(saved_output) ?? []);
	const saved = new Set(listSaved(results));
	const conventionSaved = listSaved(readResults);
	const savedResults = results.filter((block) => {
		const input = JSON.stringify(calls.get(block.tool_use_id)?.call.input ?? {});

		return !readResults.includes(block) && conventionSaved.some((file) => input.includes(file));
	});
	const skillDir = path.join(params.workDir, skill_folder);
	const files = params.skillFiles ?? new Map<string, string[]>();
	const counted = new Set([...readResults, ...savedResults]);
	const resultChars = [...counted].reduce((sum, block) => sum + joinText(block).length, 0);
	const matched = results.filter((block) => {
		const item = calls.get(block.tool_use_id);
		if (item === undefined) return false;
		if (savedResults.includes(block)) return true;
		if (item.call.name === "Grep") return readResults.includes(block);

		const command = String(item.call.input?.["command"] ?? "");
		const isCheckOnly = check_command.test(command) && !skill_read.test(command);

		return item.call.name === "Bash" && !isCheckOnly && (readResults.includes(block) || command.includes(skill_folder));
	});
	const findRead = (blocksWithText: Block[]) => findConventionFiles({texts: blocksWithText.map(joinText), files, sources: params.sources});
	const missedChars = findRead(matched.filter((block) => !counted.has(block))).reduce((sum, item) => sum + item.chars, 0);
	const readFiles = results.flatMap((block) => {
		const placedCall = calls.get(block.tool_use_id);

		return placedCall === undefined || block.is_error === true ? [] : listReadFile({placed: placedCall, text: joinText(block), skillDir});
	});
	const skillTexts = events
		.filter((event) => event.type === "user")
		.flatMap((event) => listBlocks(event.message?.content))
		.flatMap((block) => (block.text?.startsWith(skill_preface) ? [block.text] : []));
	const skillChars = skillTexts.reduce((sum, text) => sum + text.length, 0);
	const skillEntries = skillTexts.map((text) => {
		const folder = text.slice(skill_preface.length).split("\n")[0] ?? "";

		return {file: `${path.basename(folder)}/SKILL.md`, chars: text.length};
	});
	const checkRuns = placed
		.filter((item) => item.call.name === "Bash")
		.reduce((sum, item) => sum + (String(item.call.input?.["command"] ?? "").match(new RegExp(check_command, "g"))?.length ?? 0), 0);
	const turns = new Set(events.filter((event) => event.type === "assistant").map((event) => event.message?.id)).size;

	const isOutside = (entry: Target): boolean => {
		if (entry.text === "/dev/null" || saved.has(entry.text)) return false;

		return entry.text.startsWith("~") || !isInside({folder: params.workDir, target: entry.target});
	};
	const isNamedPath = (entry: Target): boolean => {
		const [, top = ""] = entry.target.split(path.sep);

		return !entry.text.startsWith("/") || existsSync(path.join(path.sep, top));
	};
	const outsideCalls = placed.flatMap((item) =>
		listTargets(item)
			.filter((entry) => isOutside(entry) && (item.call.name !== "Bash" || isNamedPath(entry)))
			.map((entry) => `${item.call.name} ${entry.text}`),
	);
	const outsideShells = placed
		.filter((item) => item.call.cwd !== undefined && item.call.name === "Bash")
		.filter((item) => {
			const command = String(item.call.input?.["command"] ?? "");
			const moved = findFolderAt({command, folder: item.folder, index: command.length});

			return !isInside({folder: params.workDir, target: moved}) && !command.includes(params.workDir);
		})
		.map((item) => `Bash cwd ${item.folder}`);
	const outsideSkills = skillTexts
		.map((text) => text.slice(skill_preface.length).split("\n")[0] ?? "")
		.filter((folder) => !isInside({folder: params.workDir, target: folder}))
		.map((folder) => `Skill ${folder}`);
	const outside = [...outsideCalls, ...outsideShells, ...outsideSkills];

	const result = events.findLast((event) => event.type === "result");
	const isStream = events.some((event) => event.type === "system" && event.subtype === "init");
	const messages = new Map(
		events.flatMap((event) =>
			event.type === "assistant" && event.message?.usage ? [[event.message.id, event.message.usage] as const] : [],
		),
	);
	const usages = result?.modelUsage ? Object.values(result.modelUsage) : [...messages.values()];
	const inputNames = result?.modelUsage ? model_keys : input_keys;
	const outputName = result?.modelUsage ? "outputTokens" : "output_tokens";

	return {
		input: usages.reduce((sum, usage) => sum + inputNames.reduce((part, name) => part + (usage[name] ?? 0), 0), 0),
		output: usages.reduce((sum, usage) => sum + (usage[outputName] ?? 0), 0),
		turns,
		conventionChars: resultChars + missedChars + skillChars,
		conventionFiles: mergeFiles([...readFiles, ...skillEntries, ...findRead(matched)]),
		checkRuns,
		outside,
		isFinished: result === undefined ? !isStream && messages.size > 0 : result.is_error !== true && result.subtype === "success",
		costUsd: result?.total_cost_usd,
	};
};
