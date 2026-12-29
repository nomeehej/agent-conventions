import type {Stats} from "node:fs";
import {lstat, readFile, readdir, rm, writeFile} from "node:fs/promises";
import path from "node:path";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 파일 하나의 변경
//
// content  파일의 새 본문입니다. 없는 경우, 이미 있는 파일을 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface GeneratedFileMutation {
	targetPath: string;
	content?: string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 파일의 반영 결과
//
// deletedPaths  실제로 삭제된 파일의 절대 경로입니다. 원래 없던 파일은 포함되지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface GeneratedFileWriteResult {
	deletedPaths: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일 정보의 조회
//
// @desc  경로에 있는 파일의 정보를 반환하며, 파일이 없는 경우 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readTargetStats = async (targetPath: string): Promise<Stats | undefined> => {
	try {
		return await lstat(targetPath);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;

		throw error;
	}
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 폴더의 파일명 조회
//
// @desc        폴더에 있는 파일명을 정렬하여 반환하며, 폴더가 없는 경우 빈 목록을 반환합니다.
// @constraint  생성 폴더에는 일반 파일만 허용하며, 하위 폴더나 심볼릭 링크가 있는 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readGeneratedDirectoryFileNames = async (directoryPath: string): Promise<string[]> => {
	const directoryStats = await readTargetStats(directoryPath);
	if (directoryStats === undefined) return [];
	if (!directoryStats.isDirectory()) throw new Error(`Generated file path must be a real directory: ${directoryPath}`);

	const entries = await readdir(directoryPath, {withFileTypes: true});

	for (const entry of entries) {
		if (!entry.isFile()) throw new Error(`Generated directory entry must be a regular file: ${path.join(directoryPath, entry.name)}`);
	}

	return entries.map((entry) => entry.name).sort((left, right) => left.localeCompare(right, "en-US"));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 파일의 본문 조회
//
// @desc  파일의 본문을 반환하며, 심볼릭 링크나 폴더인 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readGeneratedRegularFile = async (targetPath: string): Promise<string> => {
	const stats = await lstat(targetPath);
	if (!stats.isFile()) throw new Error(`Generated file must be a regular file, not a symlink or directory: ${targetPath}`);

	return await readFile(targetPath, "utf8");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성 파일의 반영
//
// @desc     변경의 목록에 따라 파일을 쓰거나 삭제하며, 삭제된 파일의 경로를 반환합니다.
// @caution  첫 파일을 쓰기 전에 모든 대상을 확인해야, 잘못된 대상이 있는 경우 어떤 파일도 변경되지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const replaceGeneratedFiles = async (mutations: GeneratedFileMutation[]): Promise<GeneratedFileWriteResult> => {
	const targetPaths = mutations.map((mutation) => path.resolve(mutation.targetPath));
	if (new Set(targetPaths).size !== targetPaths.length) {
		throw new Error("Generated file transaction must not contain duplicate target paths.");
	}

	const statsByPath = new Map<string, Stats | undefined>();

	for (const targetPath of targetPaths) {
		const stats = await readTargetStats(targetPath);
		if (stats && !stats.isFile()) throw new Error(`Generated file target must be a regular file when it already exists: ${targetPath}`);

		statsByPath.set(targetPath, stats);
	}

	const deletedPaths: string[] = [];

	for (const [index, mutation] of mutations.entries()) {
		const targetPath = targetPaths[index] ?? mutation.targetPath;

		if (mutation.content === undefined) {
			if (statsByPath.get(targetPath) !== undefined) {
				await rm(targetPath, {force: true});
				deletedPaths.push(targetPath);
			}

			continue;
		}

		await writeFile(targetPath, mutation.content, "utf8");
	}

	return {deletedPaths};
};
