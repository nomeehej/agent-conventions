import {all_option, runAll} from "./all.ts";
import {isEntry} from "./entry.ts";
import {listFiles} from "./files.ts";
import {findParser, missing_parser} from "./parser.ts";
import {fail_code, printSummary} from "./report.ts";
import {loadRules, runRules} from "./rules.ts";

const usage = "쓰는 법: node check.ts --rule 3.8,4.3 <파일이나 폴더>";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사만 있는 스킬의 실행 값
//
// skillUrl     스킬 `check.ts`의 `import.meta.url`입니다. 검사는 그 옆의 `check/` 폴더에서 불러옵니다.
// checkedFile  폴더에서 검사할 파일의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface RunRuleCommandParams {
	skillUrl: string;
	checkedFile: RegExp;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 검사의 명령 실행
//
// @desc        `--rule`의 검사를 전달된 파일에 실행하여 위반을 출력하며, 위반이 있는 경우 종료 코드를 1로 설정합니다.
// @constraint  `--all`이 있으면 옆에 있는 모든 스킬의 검사를 대신 실행합니다.
// @constraint  `--rule`이나 파일이 없으면 검사한 것이 없으므로, 쓰는 법을 출력하고 종료 코드를 1로 설정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const runRuleCommand = async (params: RunRuleCommandParams): Promise<void> => {
	if (process.argv.includes(all_option)) return runAll();

	const selected = await loadRules(process.argv.slice(2), params.skillUrl);
	if (selected === undefined) return;

	const parser = await findParser();
	const isIncomplete = selected.rules.length === 0 || selected.rest.length === 0;
	if (isIncomplete || parser === undefined) {
		console.error(isIncomplete ? usage : missing_parser);
		process.exitCode = fail_code;

		return;
	}

	const files = selected.rest.flatMap((path) => listFiles(path, params.checkedFile));
	const violations = runRules(selected.rules, files, parser.parseSync);

	for (const line of violations) console.log(line);

	printSummary(files.length, violations.length);
};

if (isEntry(import.meta.url)) void runAll();
