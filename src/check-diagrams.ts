import {renderMermaidASCII} from "beautiful-mermaid";
import {buildSkillPaths, isBuildableSkill, listSkillNames} from "./config.js";
import {readSkillRules} from "./parser.js";
import {parseRuleBody} from "./rule-body.js";

// 사이트 본문에서 가로 스크롤 없이 읽히는 최대 폭입니다.
export const maxDiagramColumns = 125;

// ----------------------------------------------------------------------------------------
// mermaid 펜스 하나를 문자 격자로 그린 결과
//
// index    규칙 안에서 몇 번째 펜스인지입니다. 0부터 셉니다.
// columns  격자의 폭입니다. 그리지 못했으면 0입니다.
// error    그리지 못한 이유입니다.
// ----------------------------------------------------------------------------------------
export interface DiagramReport {
	skill: string;
	ruleId: string;
	index: number;
	columns: number;
	rows: number;
	error?: string;
}

// 한글은 두 칸이라 폭이 0인 문자를 덧붙여 격자의 칸을 맞춥니다.
const wideCharacter = /[ᄀ-ᇿ　-〿㄰-㆏가-힯一-鿿぀-ヿ＀-｠]/g;
const widenCjk = (source: string): string => source.replace(wideCharacter, (character) => `${character}​`);

export const checkDiagrams = async (): Promise<DiagramReport[]> => {
	const reports: DiagramReport[] = [];

	for (const skillName of await listSkillNames()) {
		if (!(await isBuildableSkill(skillName))) continue;

		for (const rule of await readSkillRules(buildSkillPaths(skillName))) {
			const fences = parseRuleBody(rule.body).prose.filter((node) => node.type === "code" && node.lang === "mermaid");

			fences.forEach((fence, index) => {
				if (fence.type !== "code") return;

				// 렌더러가 라벨의 괄호에서 글을 자르므로 오류로 봅니다.
				const parenthesizedLabel = [...fence.code.matchAll(/(?<=[[({])"([^"\n]*)"/g)].find((match) => /[()]/.test(match[1] ?? ""));
				if (parenthesizedLabel) {
					reports.push({
						skill: skillName,
						ruleId: rule.fileName,
						index,
						columns: 0,
						rows: 0,
						error: `라벨에 괄호: ${parenthesizedLabel[0]}`,
					});
					return;
				}

				try {
					const grid = renderMermaidASCII(widenCjk(fence.code), {paddingX: 3, paddingY: 2, boxBorderPadding: 1, colorMode: "none"});
					const lines = grid.replace(/\s+$/, "").split("\n");
					reports.push({
						skill: skillName,
						ruleId: rule.fileName,
						index,
						columns: Math.max(...lines.map((line) => line.length)),
						rows: lines.length,
					});
				} catch (error) {
					reports.push({
						skill: skillName,
						ruleId: rule.fileName,
						index,
						columns: 0,
						rows: 0,
						error: error instanceof Error ? error.message : String(error),
					});
				}
			});
		}
	}

	return reports;
};
