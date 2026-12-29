import {readFile} from "node:fs/promises";

import type {LoadedSkillDocument, SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬 진입점의 확인
//
// @desc  `SKILL.md`가 없거나 읽을 수 없는 경우, 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const assertProgressiveSkillEntrypoint = async (skillPaths: SkillPaths, document: LoadedSkillDocument): Promise<void> => {
	try {
		await readFile(skillPaths.skillEntrypointPath, "utf8");
	} catch (error) {
		const errorCode = (error as NodeJS.ErrnoException).code;
		if (errorCode === "ENOENT") {
			throw new Error(`${document.skillName}: skill is missing readable SKILL.md at ${skillPaths.skillEntrypointPath}.`);
		}

		throw new Error(`${document.skillName}: SKILL.md is not a readable file at ${skillPaths.skillEntrypointPath}.`, {cause: error});
	}
};
