import {readdirSync, statSync} from "node:fs";
import {join} from "node:path";

const skipped_folder = /^(?:node_modules|dist|build|coverage|\..+)$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 파일의 목록 조회
//
// @desc  폴더에서는 이름이 checkedFile에 맞는 파일만 찾고, 파일이 전달된 경우 확장자와 관계없이 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listFiles = (path: string, checkedFile: RegExp): string[] => {
	if (!statSync(path).isDirectory()) return [path];

	return readdirSync(path)
		.filter((name) => !skipped_folder.test(name))
		.flatMap((name) => listFiles(join(path, name), checkedFile))
		.filter((file) => checkedFile.test(file));
};
