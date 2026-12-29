import {loadTargetSkillPaths} from "../src/config.js";
import {validateSkill} from "../src/validate.js";

for (const skillPaths of await loadTargetSkillPaths(process.argv.slice(2))) {
	await validateSkill(skillPaths);
}
