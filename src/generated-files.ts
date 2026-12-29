import type {Stats} from "node:fs";
import {lstat, readFile, readdir, rm, writeFile} from "node:fs/promises";
import path from "node:path";

// content가 undefined면 있던 파일을 지웁니다.
export interface GeneratedFileMutation {
	targetPath: string;
	content?: string;
}

// 있던 파일을 실제로 지운 경로만 담습니다.
export interface GeneratedFileWriteResult {
	deletedPaths: string[];
}

const readTargetStats = async (targetPath: string): Promise<Stats | undefined> => {
	try {
		return await lstat(targetPath);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;

		throw error;
	}
};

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

export const readGeneratedRegularFile = async (targetPath: string): Promise<string> => {
	const stats = await lstat(targetPath);
	if (!stats.isFile()) throw new Error(`Generated file must be a regular file, not a symlink or directory: ${targetPath}`);

	return await readFile(targetPath, "utf8");
};

export const replaceGeneratedFiles = async (mutations: GeneratedFileMutation[]): Promise<GeneratedFileWriteResult> => {
	const targetPaths = mutations.map((mutation) => path.resolve(mutation.targetPath));
	if (new Set(targetPaths).size !== targetPaths.length) {
		throw new Error("Generated file transaction must not contain duplicate target paths.");
	}

	// 쓰기 전에 대상을 모두 확인해야 하나라도 막혔을 때 아무것도 바뀌지 않습니다.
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
