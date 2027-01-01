import {runRuleCommand} from "../check-kit/command.ts";
import {fail_code} from "../check-kit/report.ts";
import {missing_postcss} from "./check/style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// CSS 검사의 상수
//
// checked_file  폴더에서 검사할 파일의 이름입니다. `className`과 `style`을 확인하므로 TypeScript 파일도 포함합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts|css)$/;

try {
	await runRuleCommand({skillUrl: import.meta.url, checkedFile: checked_file});
} catch (error) {
	if (!(error instanceof Error && error.message === missing_postcss)) throw error;

	console.error(missing_postcss);
	process.exitCode = fail_code;
}
