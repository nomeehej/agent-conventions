import {buildSkill} from "../src/build.js";
import {parseCliArgs, loadTargetSkillPaths} from "../src/config.js";
import {buildSite} from "../src/site.js";

const args = process.argv.slice(2);

for (const skillPaths of await loadTargetSkillPaths(args)) {
	await buildSkill(skillPaths);
}

// fixture로 만들 때는 저장소의 사이트를 다시 쓰지 않습니다.
if (parseCliArgs(args).skillRootDir === undefined) await buildSite();
