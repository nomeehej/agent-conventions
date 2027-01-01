import type {RunScore} from "./score.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 표의 상수
//
// incomplete_flags  위반 수와 토큰을 평균에 넣지 않는 실행의 표시입니다.
// table_head        결과 표의 머리입니다. 검사의 위반과 리뷰의 위반은 다른 열입니다.
// rule_file         규칙 원문의 파일입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const incomplete_flags = new Set(["실행 기록 없음", "실행 실패", "변경 없음", "구문 오류"]);
const table_head = [
	"판",
	"과제",
	"실행",
	"검사 위반",
	"리뷰 위반",
	"입력 토큰",
	"출력 토큰",
	"턴",
	"컨벤션 글 토큰",
	"규칙 원문",
	"검사 실행",
	"실행 USD",
	"리뷰 USD",
	"표시",
];
const rule_file = /(?:^|\/)rules\/[^/]+\.md$/;
const cost_digits = 2;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 값
//
// @desc  실행마다의 평균이며, 값이 없는 열은 undefined입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Means {
	check?: number;
	review?: number;
	input?: number;
	output?: number;
	turns?: number;
	convention?: number;
	rules?: number;
	checkRuns?: number;
	cost?: number;
	reviewCost?: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 평균 계산
//
// @desc  모든 실행에 값이 있는 경우의 평균을 반환하며, 하나라도 없으면 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const average = (values: (number | undefined)[]): number | undefined => {
	const known = values.filter((value) => value !== undefined);
	if (known.length === 0 || known.length !== values.length) return undefined;

	return known.reduce((sum, value) => sum + value, 0) / known.length;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 묶음의 평균
//
// @desc  비교할 수 있는 실행의 위반 수, 토큰, 비용의 평균을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readMeans = (scores: RunScore[]): Means => ({
	check: average(scores.map((score) => score.check.length)),
	review: average(scores.map((score) => score.review?.length)),
	input: average(scores.map((score) => score.usage?.input)),
	output: average(scores.map((score) => score.usage?.output)),
	turns: average(scores.map((score) => score.usage?.turns)),
	convention: average(scores.map((score) => score.conventionTokens)),
	rules: average(scores.map((score) => score.usage?.conventionFiles.filter((item) => rule_file.test(item.file)).length)),
	checkRuns: average(scores.map((score) => score.usage?.checkRuns)),
	cost: average(scores.map((score) => score.usage?.costUsd)),
	reviewCost: average(scores.map((score) => score.reviewCostUsd)),
});

const showCount = (value: number | undefined): string => (value === undefined ? "-" : String(Math.round(value * 10) / 10));

const showTokens = (value: number | undefined): string => (value === undefined ? "-" : Math.round(value).toLocaleString("en-US"));

const showCost = (value: number | undefined): string => (value === undefined ? "-" : value.toFixed(cost_digits));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 한 줄
//
// @desc  판, 과제, 실행 수, 평균, 표시를 Markdown 표의 한 줄로 만들어 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderRow = (cells: string[]): string => `| ${cells.join(" | ")} |`;

const renderMeans = (means: Means): string[] => [
	showCount(means.check),
	showCount(means.review),
	showTokens(means.input),
	showTokens(means.output),
	showCount(means.turns),
	showTokens(means.convention),
	showCount(means.rules),
	showCount(means.checkRuns),
	showCost(means.cost),
	showCost(means.reviewCost),
];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제 합계
//
// @desc  과제마다의 평균을 더해 반환하며, 값이 없는 과제가 있는 열은 undefined입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sumMeans = (rows: Means[]): Means => {
	const sum = (values: (number | undefined)[]) => {
		const mean = average(values);

		return mean === undefined ? undefined : mean * values.length;
	};

	return {
		check: sum(rows.map((row) => row.check)),
		review: sum(rows.map((row) => row.review)),
		input: sum(rows.map((row) => row.input)),
		output: sum(rows.map((row) => row.output)),
		turns: sum(rows.map((row) => row.turns)),
		convention: sum(rows.map((row) => row.convention)),
		rules: sum(rows.map((row) => row.rules)),
		checkRuns: sum(rows.map((row) => row.checkRuns)),
		cost: sum(rows.map((row) => row.cost)),
		reviewCost: sum(rows.map((row) => row.reviewCost)),
	};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 표의 작성
//
// @desc        판과 과제마다 실행마다의 평균을, 과제가 둘 이상이면 판마다의 과제 합계를 Markdown 표로 반환합니다.
// @constraint  검사의 위반과 리뷰의 위반은 더하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderReport = (scores: RunScore[]): string => {
	const versions = [...new Set(scores.map((score) => score.version))];
	const tasks = [...new Set(scores.map((score) => score.task))];

	const lines = versions.flatMap((version) => {
		const own = scores.filter((score) => score.version === version);
		const commit = own[0]?.commit;
		const label = commit === undefined ? version : `${version} (${commit})`;

		const rows = tasks.flatMap((task) => {
			const runs = own.filter((score) => score.task === task);
			const finished = runs.filter((score) => !score.flags.some((flag) => incomplete_flags.has(flag)));
			const flags = [...new Set(runs.flatMap((score) => score.flags))].join(", ");
			const count = finished.length === runs.length ? String(runs.length) : `${finished.length}/${runs.length}`;

			return runs.length === 0 ? [] : [{means: readMeans(finished), cells: [label, task, count], flags}];
		});
		const total = [label, "과제 합계", String(own.length), ...renderMeans(sumMeans(rows.map((row) => row.means))), ""];

		return [
			...rows.map((row) => renderRow([...row.cells, ...renderMeans(row.means), row.flags])),
			...(rows.length > 1 ? [renderRow(total)] : []),
		];
	});

	return [renderRow(table_head), renderRow(table_head.map(() => "---")), ...lines].join("\n");
};
