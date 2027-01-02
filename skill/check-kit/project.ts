import {existsSync, readFileSync} from "node:fs";
import {dirname, join, relative, resolve, sep} from "node:path";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 파일의 프로젝트를 읽는 상수
//
// extends_value  `biome.json`의 `extends`에 적은 글이나 목록입니다.
// quoted_value   따옴표로 감싼 값입니다.
// root_entry     중첩한 설정이 바깥의 루트 설정을 가져오는 `extends`의 값입니다.
// nested_config  루트가 아닌 `biome.json`이라고 적은 글입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const extends_value = /"extends"\s*:\s*("[^"]*"|\[[^\]]*\])/;
const quoted_value = /"([^"]*)"/g;
const root_entry = "//";
const nested_config = /"root"\s*:\s*false/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설정 파일 하나
//
// path  설정 파일의 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface BiomeFile {
	path: string;
	text: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에 적용되는 Biome 설정
//
// folder  경로 패턴의 기준 폴더입니다.
// files   설정 파일이며, 가져온 설정이 앞입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface BiomeConfig {
	folder: string;
	files: BiomeFile[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 위 폴더의 조회
//
// @desc  전달된 폴더부터 위로 올라가, 조건에 맞는 첫 폴더를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findUp = (folder: string, isFound: (folder: string) => boolean): string | undefined => {
	if (isFound(folder)) return folder;

	return dirname(folder) === folder ? undefined : findUp(dirname(folder), isFound);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 가장 바깥 폴더의 조회
//
// @desc  전달된 폴더부터 위로 올라가, 조건에 맞는 마지막 폴더를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findOutermost = (folder: string, isFound: (folder: string) => boolean): string | undefined => {
	const found = findUp(folder, isFound);
	if (found === undefined || dirname(found) === found) return found;

	return findOutermost(dirname(found), isFound) ?? found;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 프로젝트 루트
//
// @desc        `.git`이 있는 위 폴더를, 없으면 `package.json`이 있는 가장 바깥 폴더를, 그것도 없으면 작업 폴더를 반환합니다.
// @constraint  어느 폴더에서 실행해도 결과가 같도록, 작업 폴더가 아니라 파일의 위치에서 찾습니다.
// @caution     패키지 하나가 루트가 되면 다른 패키지의 토큰과 위 폴더의 이름을 놓치므로, 가장 바깥의 `package.json`을 씁니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findProjectRoot = (path: string): string => {
	const folder = dirname(resolve(path));
	const holds = (name: string) => (candidate: string) => existsSync(join(candidate, name));

	return findUp(folder, holds(".git")) ?? findOutermost(folder, holds("package.json")) ?? process.cwd();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 기준 폴더와 경로
//
// folder  경로의 기준 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface PathFromParams {
	folder: string;
	path: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 폴더를 기준으로 한 경로
//
// @desc  폴더를 기준으로 `/`로 나눈 경로를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const toPathFrom = (params: PathFromParams): string => relative(params.folder, resolve(params.path)).split(sep).join("/");

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설정 파일의 글
//
// @desc  폴더의 `biome.json`이나 전달된 설정 파일을 BOM 없이 반환하며, 파일이 없으면 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readConfigFile = (path: string): BiomeFile | undefined =>
	existsSync(path) ? {path, text: readFileSync(path, "utf8").replace(/^\uFEFF/, "")} : undefined;

const holdsConfig = (folder: string): boolean => existsSync(join(folder, "biome.json")) || existsSync(join(folder, "biome.jsonc"));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설정과 가져온 설정의 목록
//
// @desc        설정 파일의 `extends`를 따라가, 가져온 설정을 앞에 두고 반환합니다.
// @constraint  `//`는 바깥의 루트 설정이며, 상대 경로는 그 설정 파일의 폴더를 기준으로 합니다.
// @caution     패키지 이름으로 가져온 설정과 `biome.jsonc`는 읽지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listConfigFiles = (file: BiomeFile, seen: Set<string>): BiomeFile[] => {
	if (seen.has(file.path)) return [];

	seen.add(file.path);

	const [, value = ""] = extends_value.exec(file.text) ?? [];
	const extended = [...value.matchAll(quoted_value)].flatMap(([, entry = ""]) => {
		const found = entry === root_entry ? findRootConfig(dirname(file.path)) : readExtended(file, entry);

		return found === undefined ? [] : listConfigFiles(found, seen);
	});

	return [...extended, file];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 바깥의 루트 설정
//
// @desc  위 폴더에서 루트인 설정이 있는 첫 폴더의 `biome.json`을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRootConfig = (folder: string): BiomeFile | undefined => {
	const isRoot = (candidate: string) =>
		holdsConfig(candidate) && !nested_config.test(readConfigFile(join(candidate, "biome.json"))?.text ?? "");
	const root = dirname(folder) === folder ? undefined : findUp(dirname(folder), isRoot);

	return root === undefined ? undefined : readConfigFile(join(root, "biome.json"));
};

const readExtended = (file: BiomeFile, entry: string): BiomeFile | undefined =>
	entry.startsWith(".") || entry.endsWith(".json") ? readConfigFile(resolve(dirname(file.path), entry)) : undefined;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에 적용되는 Biome 설정 조회
//
// @desc        파일에 가장 가까운 `biome.json`과 그 설정이 가져온 설정을 반환합니다.
// @constraint  Biome과 같이, 가져온 설정의 경로 패턴도 파일에 가장 가까운 설정의 폴더를 기준으로 합니다.
// @caution     `biome.jsonc`는 읽지 않으며, 그 파일이 있는 폴더의 바깥 설정도 적용하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findBiomeConfig = (path: string): BiomeConfig => {
	const folder = findUp(dirname(resolve(path)), holdsConfig);
	const file = folder === undefined ? undefined : readConfigFile(join(folder, "biome.json"));
	if (folder === undefined || file === undefined) return {folder: process.cwd(), files: []};

	return {folder, files: listConfigFiles(file, new Set())};
};
