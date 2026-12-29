import {buildSkill} from "../src/build.js";
import {parseCliArgs, loadTargetSkillPaths} from "../src/config.js";
import {buildSite} from "../src/site.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 빌드 명령의 인자
//
// args  `--skill-root`로 다른 폴더를 빌드하는 경우, 저장소의 사이트는 생성하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const args = process.argv.slice(2);

for (const skillPaths of await loadTargetSkillPaths(args)) {
	await buildSkill(skillPaths);
}

if (parseCliArgs(args).skillRootDir === undefined) await buildSite();
