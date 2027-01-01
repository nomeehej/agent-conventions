import {writeFile} from "node:fs/promises";
import path from "node:path";

import {readGeneratedRegularFile} from "./generated-files.js";
import {renderSkillEntrypoint} from "./layers.js";
import {readResolvedSkillDocuments} from "./parser.js";
import type {SkillPaths} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// `SKILL.md`의 규칙 목록 작성
//
// @desc  현재 규칙으로 `SKILL.md`의 두 표시 사이를 다시 작성하며, companion을 읽을 수 없는 경우 아무것도 쓰지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildSkill = async (skillPaths: SkillPaths): Promise<void> => {
	const documents = await readResolvedSkillDocuments(skillPaths);
	const rootDocument = documents.at(-1);
	if (!rootDocument) throw new Error(`Failed to resolve root skill document for "${skillPaths.skillName}".`);

	const source = await readGeneratedRegularFile(skillPaths.skillEntrypointPath);
	await writeFile(skillPaths.skillEntrypointPath, renderSkillEntrypoint(source, rootDocument.rules), "utf8");
	console.log(`Wrote ${path.relative(skillPaths.skillDir, skillPaths.skillEntrypointPath)}`);
};
