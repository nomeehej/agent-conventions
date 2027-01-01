import {existsSync} from "node:fs";
import {readdir, readFile} from "node:fs/promises";
import path from "node:path";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 읽은 컨벤션 파일을 찾는 상수
//
// text_file    컨벤션 글과 검사의 파일입니다.
// line_number  `Read` 도구의 출력에서 줄 앞에 붙는 번호입니다.
// block_lines  같은 파일로 보는, 이어진 줄의 최소 수입니다.
// block_chars  같은 파일로 보는, 이어진 줄의 최소 글자 수입니다. 여러 파일에 있는 짧은 줄을 거릅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const text_file = /\.(?:md|ts|mjs|json)$/;
const line_number = /^\s*\d+(?:\t|→)/;
const block_lines = 3;
const block_chars = 80;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 읽은 컨벤션 파일
//
// file   스킬 폴더를 기준으로 한 경로입니다.
// chars  그 파일에서 읽은 글자 수이며, 두 번 읽으면 두 번 셉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ConventionFile {
	file: string;
	chars: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 같은 파일의 글자 수 합계
//
// @desc  파일마다 글자 수를 더해 경로의 차례로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const mergeFiles = (files: ConventionFile[]): ConventionFile[] => {
	const totals = new Map<string, number>();

	for (const item of files) totals.set(item.file, (totals.get(item.file) ?? 0) + item.chars);

	return [...totals].map(([file, chars]) => ({file, chars})).toSorted((left, right) => left.file.localeCompare(right.file));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 파일의 조회
//
// @desc  설치한 스킬 폴더의 파일을 줄 단위로 읽어 반환하며, 폴더가 없으면 빈 값을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readSkillFiles = async (skillDir: string): Promise<Map<string, string[]>> => {
	if (!existsSync(skillDir)) return new Map();

	const entries = (await readdir(skillDir, {recursive: true, withFileTypes: true})).filter(
		(entry) => entry.isFile() && text_file.test(entry.name),
	);
	const files = await Promise.all(
		entries.map(async (entry) => {
			const file = path.join(entry.parentPath, entry.name);

			return [path.relative(skillDir, file).split(path.sep).join("/"), (await readFile(file, "utf8")).split("\n")] as const;
		}),
	);

	return new Map(files.toSorted(([left], [right]) => left.localeCompare(right)));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이어진 같은 줄을 세는 입력
//
// output  도구가 반환한 글의 줄입니다.
// lines   파일의 줄입니다.
// start   글에서 비교를 시작하는 줄의 번호입니다.
// at      파일에서 비교를 시작하는 줄의 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface CountSameParams {
	output: string[];
	lines: string[];
	start: number;
	at: number;
}

const countSame = (params: CountSameParams): number => {
	const line = params.output[params.start];
	if (line === undefined || line !== params.lines[params.at]) return 0;

	return countSame({...params, start: params.start + 1, at: params.at + 1}) + 1;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 줄 하나의 위치
//
// line   줄의 글입니다.
// file   스킬 폴더를 기준으로 한 경로입니다.
// lines  그 파일의 모든 줄입니다.
// at     줄의 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Place {
	line: string;
	file: string;
	lines: string[];
	at: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글 하나에서 파일을 찾는 입력
//
// text    도구가 반환한 글입니다.
// places  줄의 글마다의 위치입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ListTextFilesParams {
	text: string;
	places: Map<string, Place[]>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 글 하나에서 읽은 파일
//
// @desc  글의 앞에서부터 파일의 이어진 줄과 같은 구간을 찾아 구간마다 파일과 글자 수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTextFiles = (params: ListTextFilesParams): ConventionFile[] => {
	const output = params.text.split("\n").map((line) => line.replace(line_number, ""));

	return output.reduce<{next: number; found: ConventionFile[]}>(
		(state, line, start) => {
			if (start < state.next) return state;

			const candidates = line === "" ? [] : (params.places.get(line) ?? []);
			const best = candidates
				.map((place) => ({file: place.file, length: countSame({output, lines: place.lines, start, at: place.at})}))
				.toSorted((left, right) => right.length - left.length)[0];
			if (best === undefined || best.length < block_lines) return state;

			const chars = output.slice(start, start + best.length).reduce((sum, item) => sum + item.length + 1, 0);

			return chars < block_chars ? state : {next: start + best.length, found: state.found.concat({file: best.file, chars})};
		},
		{next: 0, found: []},
	).found;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 읽은 글과 파일을 맞추는 입력
//
// texts  도구가 반환한, 컨벤션을 읽었을 수 있는 글입니다.
// files  스킬 폴더의 파일마다의 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface FindConventionFilesParams {
	texts: string[];
	files: Map<string, string[]>;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 읽은 컨벤션 파일의 조회
//
// @desc        글에서 파일의 이어진 줄과 같은 구간을 찾아, 파일마다 읽은 글자 수를 반환합니다.
// @constraint  셸 명령은 파일 이름을 남기지 않을 수 있으므로, 명령이 아니라 출력의 내용으로 파일을 판정합니다.
// @caution     여러 파일에 같은 구간이 있으면 가장 길게 이어지는 파일로, 길이가 같으면 경로가 앞선 파일로 셉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findConventionFiles = (params: FindConventionFilesParams): ConventionFile[] => {
	const lines = [...params.files].flatMap(([file, content]) => content.map((line, at) => ({line, file, lines: content, at})));
	const places = lines.reduce((map, place) => map.set(place.line, (map.get(place.line) ?? []).concat(place)), new Map<string, Place[]>());

	return mergeFiles(params.texts.flatMap((text) => listTextFiles({text, places})));
};
