import type {FileDiff} from "./diff.js";
import {readRuleId, renderCounted, renderDiff, renderPartial} from "./review.js";
import type {ReviewAnswer, ReviewRule} from "./review.js";
import type {AddedLines, Finding} from "./types.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정할 변경 하나
//
// counted  검사가 센 위반입니다.
// added    파일마다의 더하거나 바꾼 줄입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface VerdictChange {
	files: FileDiff[];
	counted: Finding[];
	added: AddedLines;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정 요청을 만드는 입력
//
// rules    시험의 어느 실행에서든 첫 리뷰가 지적한 규칙 가운데 과제의 스킬에 있는 것입니다.
// changes  과제의 실행마다의 변경입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface BuildVerdictParams {
	rules: ReviewRule[];
	changes: VerdictChange[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정 요청의 작성
//
// @desc        규칙의 원문과 과제의 모든 변경으로, 같은 모양의 코드를 한 번에 판정하는 요청을 만들어 반환합니다.
// @constraint  모델이 판과 첫 리뷰의 지적을 알 수 없도록, 변경은 번호로만 적고 지적한 곳은 적지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildVerdictPrompt = (params: BuildVerdictParams): string => {
	const ruleTexts = params.rules.map((rule) => `<rule id="${rule.id}">\n${rule.original.trim()}${renderPartial(rule)}\n</rule>`);
	const changeTexts = params.changes.map((change, index) =>
		[`# 변경 ${index + 1}`, "## 도구가 이미 센 위반", renderCounted(change.counted), renderDiff(change.files)].join("\n\n"),
	);

	return [
		`같은 요청으로 따로 만든 코드 변경 ${params.changes.length}개를 아래 규칙으로 검토합니다. 파일을 읽거나 명령을 실행하지 않고 이 글만 봅니다.`,
		"",
		"- 아래 규칙만 원문으로 판정합니다. 원문의 표, 예외, 허용, 예제까지 읽습니다.",
		"- 규칙마다 모든 변경을 첫 번째부터 끝까지 보고, 그 규칙에 걸릴 수 있는 코드를 모양으로 묶습니다. 모양은 이름과 글이 달라도 규칙이 같게 판정할 코드입니다.",
		"- 모양마다 한 번만 판정합니다. 같은 모양은 어느 변경에 있든 같은 판정입니다.",
		"- 원문이 직접 말하는 위반만 violates가 true입니다. 원문이 허용하거나 해석이 갈리는 모양은 false이고 places를 비웁니다.",
		"- violates가 true인 모양은 모든 변경을 다시 훑어, 그 모양이 나오는 곳을 빠짐없이 places에 적습니다.",
		"- 변경이 더하거나 바꾼 줄(`+`)만 적습니다. 원래 있던 줄의 잘못은 적지 않습니다.",
		"- `도구가 이미 센 위반`과 `도구가 확인하는 부분`의 `check.ts`가 맡은 위반은 적지 않습니다.",
		"- line은 `+`인 줄의 번호입니다. 빠진 내용이 위반이면, 빠진 곳에 가장 가까운 `+` 줄을 적습니다.",
		"- rule은 규칙의 id, change는 변경의 번호, file은 변경에 적힌 경로를 그대로 적습니다. why는 한 문장입니다.",
		"",
		"# 규칙",
		"",
		ruleTexts.join("\n\n"),
		"",
		changeTexts.join("\n\n"),
		"",
		"# 답",
		"",
		'JSON 하나만 답합니다: {"shapes": [{"rule": "typescript 4.3", "shape": "…", "why": "…", "violates": true, "places": [{"change": 1, "file": "src/a.ts", "line": 12}]}]}',
	].join("\n");
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정 답의 해석 입력
//
// answer  리뷰 모델의 답의 글이나, 형식을 지정해 받은 객체입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ParseVerdictParams extends BuildVerdictParams {
	answer: string | object;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 판정의 답 해석
//
// @desc        답의 JSON에서 위반인 모양의 곳을 읽어, 요청에 적은 변경의 차례로 위반을 한 번씩 반환합니다.
// @constraint  규칙, 파일, 줄이 맞지 않는 곳은 그 변경의 rejected에, 변경의 번호가 틀린 곳은 첫 변경의 rejected에 담습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseVerdictAnswer = (params: ParseVerdictParams): ReviewAnswer[] => {
	const text = typeof params.answer === "string" ? params.answer : JSON.stringify(params.answer);
	const parsed: {shapes?: unknown} = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
	if (!Array.isArray(parsed.shapes)) throw new Error("판정의 답에 shapes 배열이 없습니다.");

	const ids = new Set(params.rules.map((rule) => rule.id));
	const places = parsed.shapes
		.filter((shape) => shape?.violates === true)
		.flatMap((shape) => {
			const rule = readRuleId(shape.rule);

			return (Array.isArray(shape.places) ? shape.places : []).map((place: {change?: unknown; file?: unknown; line?: unknown}) => {
				const change = Number(place?.change) - 1;
				const file = String(place?.file ?? "").replace(/^(?:\.\/|after\/)/, "");
				const line = Number(place?.line);
				const index = params.changes[change] === undefined ? 0 : change;
				const isKnown = ids.has(rule) && params.changes[change]?.added.get(file)?.has(line) === true;
				if (!isKnown) return {index, rejected: JSON.stringify({rule: shape.rule, ...place})};

				return {index, finding: {skill: rule.split(" ")[0] ?? "", rule, file, line, message: String(shape.why ?? "")}};
			});
		});

	return params.changes.map((_change, index) => {
		const own = places.filter((place) => place.index === index);
		const findings = new Map(
			own.flatMap((place) =>
				place.finding ? [[[place.finding.rule, place.finding.file, place.finding.line].join("\0"), place.finding] as const] : [],
			),
		);

		return {findings: [...findings.values()], rejected: own.flatMap((place) => (place.rejected === undefined ? [] : [place.rejected]))};
	});
};
