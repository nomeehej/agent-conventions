import {lstat, readFile} from "node:fs/promises";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 생성물이 있는 파일의 본문 조회
//
// @desc  파일의 본문을 반환하며, 스킬 밖의 파일에 쓰거나 읽지 않도록 심볼릭 링크나 폴더인 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const readGeneratedRegularFile = async (targetPath: string): Promise<string> => {
	const stats = await lstat(targetPath);
	if (!stats.isFile()) throw new Error(`Generated file must be a regular file, not a symlink or directory: ${targetPath}`);

	return await readFile(targetPath, "utf8");
};
