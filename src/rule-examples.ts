import {mkdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";

import {buildSkillPaths, isLayeredSkill, listSkillNames} from "./config.js";
import {toRuleStableId} from "./dependencies.js";
import {gistLanguages} from "./layers.js";
import {readSkillRuleFileNames} from "./parser.js";

const examplePattern = /^\*\*(Incorrect|Correct)\b/;
const extensionByLanguage: Record<string, string> = {text: "txt", yaml: "yml"};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 규칙 파일에서 꺼낸 코드 블록
//
// filePath  검사할 때 만드는 파일의 경로입니다. [format: <규칙 ID>/NN-kind.ext]
// line      규칙 파일에서 코드의 첫 줄 번호입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface RuleExampleFile {
	filePath: string;
	code: string;
	line: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 코드 블록의 추출
//
// @desc  예시의 순서로 번호를 붙인 코드 블록을 반환하며, 첫 예시보다 앞에 있는 짧은 예의 언어 블록은 번호 `00`의 바른 예로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listRuleExampleFiles = (source: string, ruleId: string): RuleExampleFile[] => {
	const lines = source.split("\n");
	const groups: {kind: string; blocks: {lang: string; code: string; line: number}[]}[] = [{kind: "correct", blocks: []}];

	for (let index = 0; index < lines.length; index += 1) {
		const label = examplePattern.exec(lines[index] ?? "");

		if (label) groups.push({kind: (label[1] ?? "").toLowerCase(), blocks: []});

		const fence = /^(`{3,})([\w-]*)/.exec(lines[index] ?? "");
		if (!fence) continue;

		const [, marker = "", lang = ""] = fence;
		const end = lines.findIndex((line, position) => position > index && line.trimEnd() === marker);
		if (end < 0) throw new Error(`${ruleId}: the code block opened at line ${index + 1} is not closed.`);

		if (groups.length > 1 || gistLanguages.has(lang)) {
			groups.at(-1)?.blocks.push({lang, code: `${lines.slice(index + 1, end).join("\n")}\n`, line: index + 2});
		}

		index = end;
	}

	return groups.flatMap((group, order) =>
		group.blocks.map((block, position) => {
			const suffix = group.blocks.length > 1 ? `-${position + 1}` : "";
			const testSuffix = /^\/\/ \S+(\.(?:test|spec|config|stories))\.tsx?$/m.exec(block.code.split("\n")[0] ?? "")?.[1] ?? "";
			const extension = extensionByLanguage[block.lang] ?? block.lang;
			const name = `${String(order).padStart(2, "0")}-${group.kind}${suffix}${testSuffix}.${extension}`;

			return {filePath: `${ruleId}/${name}`, code: block.code, line: block.line};
		}),
	);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 층 스킬의 예제 작성
//
// @desc  두 층 스킬의 코드 블록을 `<스킬>/examples/`의 파일로 쓰며, 파일마다 원본의 위치를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const writeRuleExamples = async (skillRootDir: string): Promise<Map<string, {ruleFile: string; line: number}>> => {
	const origins = new Map<string, {ruleFile: string; line: number}>();

	for (const skillName of await listSkillNames(skillRootDir)) {
		const skillPaths = buildSkillPaths(skillName, skillRootDir);
		if (!(await isLayeredSkill(skillPaths))) continue;

		for (const fileName of await readSkillRuleFileNames(skillPaths)) {
			const source = await readFile(path.join(skillPaths.rulesDir, fileName), "utf8");

			for (const example of listRuleExampleFiles(source, toRuleStableId(fileName))) {
				const examplePath = `${skillName}/examples/${example.filePath}`;
				const targetPath = path.join(skillRootDir, examplePath);

				await mkdir(path.dirname(targetPath), {recursive: true});
				await writeFile(targetPath, example.code);
				origins.set(examplePath, {ruleFile: `${skillName}/rules/${fileName}`, line: example.line});
			}
		}
	}

	return origins;
};
