import path from "node:path";

import {checkGeneratedSkill} from "../src/check-generated.js";
import {loadTargetSkillPaths} from "../src/config.js";

for (const skillPaths of await loadTargetSkillPaths(process.argv.slice(2))) {
	await checkGeneratedSkill(skillPaths);
	console.log(`Checked ${path.join(skillPaths.skillName, "RULES_INDEX.md")}`);
}
