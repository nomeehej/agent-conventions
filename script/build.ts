import {buildSkill} from "../src/build.js";
import {loadTargetSkillPaths} from "../src/config.js";

for (const skillPaths of await loadTargetSkillPaths(process.argv.slice(2))) {
	await buildSkill(skillPaths);
}
