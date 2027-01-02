import {renderMermaidASCII} from "beautiful-mermaid";
import {buildSkillPaths, isBuildableSkill, listSkillNames} from "./config.js";
import {readSkillRules} from "./parser.js";
import {parseRuleBody} from "./rule-body.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 흐름도의 폭을 확인하는 기준
//
// maxDiagramColumns  본문에서 가로 스크롤 없이 표시되는 최대 열의 수입니다.
// wideCharacter      한글처럼 두 열을 차지하는 문자입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const maxDiagramColumns = 125;
const wideCharacter = /[ᄀ-ᇿ　-〿㄰-㆏가-힯一-鿿぀-ヿ＀-｠]/g;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 흐름도 하나를 문자 격자로 그린 결과
//
// ruleId   규칙의 파일명입니다. `.md`가 포함됩니다.
// index    규칙 안의 순서입니다. 0부터 시작합니다.
// columns  격자의 폭입니다. 그리지 못한 경우, 0입니다.
// error    그리지 못한 이유입니다. 정상인 경우, 없습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface DiagramReport {
	skill: string;
	ruleId: string;
	index: number;
	columns: number;
	rows: number;
	error?: string;
}

const widenCjk = (source: string): string => source.replace(wideCharacter, (character) => `${character}​`);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 흐름도의 확인
//
// @desc        모든 규칙의 mermaid 흐름도를 문자 격자로 그리며, 흐름도마다 폭과 오류를 반환합니다.
// @constraint  격자로 그리면 라벨이 괄호에서 잘리므로, 라벨에 괄호가 있는 흐름도는 오류로 보고합니다.
// @caution     두 열을 차지하는 문자의 뒤에 폭이 0인 문자를 추가해야 격자의 열이 맞습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const checkDiagrams = async (): Promise<DiagramReport[]> => {
	const reports: DiagramReport[] = [];

	for (const skillName of await listSkillNames()) {
		if (!(await isBuildableSkill(skillName))) continue;

		for (const rule of await readSkillRules(buildSkillPaths(skillName))) {
			parseRuleBody(rule.body)
				.prose.filter((node) => node.type === "code" && node.lang === "mermaid")
				.forEach((fence, index) => {
					if (fence.type !== "code") return;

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
						const lines = renderMermaidASCII(widenCjk(fence.code), {paddingX: 3, paddingY: 2, boxBorderPadding: 1, colorMode: "none"})
							.replace(/\s+$/, "")
							.split("\n");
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
