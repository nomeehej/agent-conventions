import path from "node:path";

import {checkGeneratedSkill} from "../src/check-generated.js";
import {isLayeredSkill, loadTargetSkillPaths} from "../src/config.js";

for (const skillPaths of await loadTargetSkillPaths(process.argv.slice(2))) {
	await checkGeneratedSkill(skillPaths);
	const generated = (await isLayeredSkill(skillPaths)) ? "SKILL.md" : "RULES_INDEX.md";

	console.log(`Checked ${path.join(skillPaths.skillName, generated)}`);
}
