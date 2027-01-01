import {runRuleCommand} from "../check-kit/command.ts";

await runRuleCommand({skillUrl: import.meta.url, checkedFile: /(?<!\.d)\.(?:ts|tsx|mts|cts)$/});
