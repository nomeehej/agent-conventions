import {createRequire} from "node:module";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import type {Comment, Program} from "oxc-parser";

export const missing_parser = "oxc-parser가 없습니다. 검사할 프로젝트에 개발 의존성으로 설치합니다.";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 분석 함수
//
// @desc  검사할 프로젝트에 설치된 oxc-parser의 parseSync입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type ParseSync = typeof import("oxc-parser").parseSync;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사에 전달하는 파일
//
// path      프로젝트 루트를 기준으로 `/`로 나눈 경로입니다.
// root      프로젝트 루트의 경로이며, 파일 없이 글만 검사하는 경우에는 없습니다.
// program   구문 분석의 결과입니다. CSS 파일에는 없습니다.
// comments  파일의 주석입니다. CSS 파일에서는 비어 있습니다.
// failure   구문 오류로 내용을 읽지 못한 경우의 오류 문구입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface CheckedFile {
	path: string;
	root?: string;
	source: string;
	program: Program | undefined;
	comments: Comment[];
	failure: string | undefined;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패키지 조회
//
// @desc  전달된 위치를 차례로 확인하여 처음 찾은 패키지를 불러오며, 찾지 못한 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findPackage = async <Found>(name: string, bases: string[]): Promise<Found | undefined> => {
	for (const base of bases) {
		try {
			return await import(pathToFileURL(createRequire(base).resolve(name)).href);
		} catch {}
	}

	return undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패키지를 찾는 위치
//
// @desc  검사할 프로젝트의 위치와 이 파일의 위치를 차례로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listPackageBases = (): string[] => [join(process.cwd(), "package.json"), import.meta.url];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 분석기 조회
//
// @desc        검사할 프로젝트의 oxc-parser를 먼저 찾고, 없는 경우 이 파일의 위치에서 찾아 반환합니다.
// @constraint  프로젝트에 설치된 버전으로 읽어야 그 프로젝트의 문법과 일치합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findParser = (): Promise<{parseSync: ParseSync} | undefined> => findPackage("oxc-parser", listPackageBases());

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사에 전달하는 파일의 생성
//
// @desc  CSS가 아닌 파일은 구문을 분석하여 검사에 전달하는 값을 반환하며, 괄호는 구문 트리에 남기지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readCheckedFile = (path: string, source: string, parseSync: ParseSync): CheckedFile => {
	if (path.endsWith(".css")) return {path, source, program: undefined, comments: [], failure: undefined};

	const parsed = parseSync(path, source, {preserveParens: false});
	const failure = parsed.program.body.length === 0 ? parsed.errors[0]?.message : undefined;

	return {path, source, program: parsed.program, comments: parsed.comments, failure};
};
