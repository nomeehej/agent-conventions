import path from "node:path";

import {buildSkillPaths} from "./config.js";
import {readGeneratedRegularFile} from "./generated-files.js";
import {renderSkillEntrypoint} from "./layers.js";
import {readResolvedSkillDocuments} from "./parser.js";
import type {SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 생성물 확인
//
// @desc  스킬과 모든 companion의 `SKILL.md` 규칙 목록이 현재 규칙으로 만든 결과와 다른 경우 오류를 발생시킵니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const checkGeneratedSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const skillRootDir = path.dirname(skillPaths.skillDir);

	for (const document of await readResolvedSkillDocuments(skillPaths)) {
		const {skillEntrypointPath} = buildSkillPaths(document.skillName, skillRootDir);
		const actual = await readGeneratedRegularFile(skillEntrypointPath);
		if (actual === renderSkillEntrypoint(actual, document.rules)) continue;

		throw new Error(`${document.skillName}: stale generated rule list in ${skillEntrypointPath}. Run the skill build.`);
	}
};
