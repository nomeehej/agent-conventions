import type {RunScore} from "./score.js";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 표의 상수
//
// incomplete_flags    위반 수와 토큰을 평균에 넣지 않는 실행의 표시입니다.
// rule_file           규칙 원문의 파일입니다. 옛 판은 번호 뒤에 이름이 붙습니다.
// sentence_end        번호가 없는 검사 문구에서 첫 문장이 끝나는 곳입니다.
// named_tail          첫 문장의 끝에 괄호로 적은 이름이나 수이며, 같은 규칙을 이름마다 따로 세지 않도록 뗍니다.
// noise_level         p가 이 값보다 작으면 흔들림보다 큰 차이로 적습니다.
// exact_labeling_max  판의 표시를 바꾸는 방법이 이 수까지면 모두 세고, 넘으면 표본을 뽑습니다.
// sample_count        뽑는 표본의 수입니다.
// float_tolerance     합의 반올림 오차를 같은 값으로 보는 한도입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const incomplete_flags = new Set(["실행 기록 없음", "실행 실패", "변경 없음", "구문 오류"]);
const rule_file = /(?:^|\/)rules\/\d\d-\d\d(?:-[^/]+)?\.md$/;
const sentence_end = /[.:] /;
const named_tail = /\([^()]*\)$/;
const cost_digits = 2;
const noise_level = 0.05;
const exact_labeling_max = 2_000_000;
const sample_count = 200_000;
const float_tolerance = 1e-9;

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
// 실행이 어긴 규칙의 수
//
// @desc     검사와 리뷰의 위반에서 규칙마다 한 번씩 세며, 리뷰하지 않은 실행은 undefined를 반환합니다.
// @caution  번호가 없는 검사의 위반은 문구의 첫 문장으로 가리므로, 같은 규칙의 리뷰 위반과는 따로 세어집니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const countRules = (score: RunScore): number | undefined => {
	if (score.review === undefined) return undefined;

	const names = [...score.check, ...score.review].map(
		(item) => item.rule ?? `${item.skill} ${item.message.split(sentence_end)[0]?.replace(named_tail, "")}`,
	);

	return new Set(names).size;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 숫자
//
// @desc  수, 토큰, 비용을 표에 적는 글로 반환하며, 값이 없으면 `-`를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const showCount = (value: number | undefined): string => (value === undefined ? "-" : String(Math.round(value * 10) / 10));

const showTokens = (value: number | undefined): string => (value === undefined ? "-" : Math.round(value).toLocaleString("en-US"));

const showCost = (value: number | undefined): string => (value === undefined ? "-" : value.toFixed(cost_digits));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 표의 값
//
// read  실행 하나의 값입니다. 값이 없으면 undefined입니다.
// show  평균과 차이를 적는 방법입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Column {
	head: string;
	read: (score: RunScore) => number | undefined;
	show: (value: number | undefined) => string;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 표의 열
//
// @desc  검사의 위반과 리뷰의 위반은 다른 열이며, 리뷰 비용은 마지막 열입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const columns: Column[] = [
	{head: "검사 위반", read: (score) => score.check.length, show: showCount},
	{head: "리뷰 위반", read: (score) => score.review?.length, show: showCount},
	{head: "어긴 규칙", read: countRules, show: showCount},
	{head: "입력 토큰", read: (score) => score.usage?.input, show: showTokens},
	{head: "출력 토큰", read: (score) => score.usage?.output, show: showTokens},
	{head: "턴", read: (score) => score.usage?.turns, show: showCount},
	{head: "컨벤션 글 토큰", read: (score) => score.conventionTokens, show: showTokens},
	{head: "규칙 원문", read: (score) => score.usage?.conventionFiles?.filter((item) => rule_file.test(item.file)).length, show: showCount},
	{head: "검사 실행", read: (score) => score.usage?.checkRuns, show: showCount},
	{head: "실행 USD", read: (score) => score.usage?.costUsd, show: showCost},
	{head: "리뷰 USD", read: (score) => score.reviewCostUsd, show: showCost},
];
const table_head = ["판", "과제", "실행", ...columns.map((column) => column.head), "표시"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 실행 묶음의 평균
//
// @desc  비교할 수 있는 실행의 값을 열의 차례로 평균하여 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readMeans = (scores: RunScore[]): (number | undefined)[] => columns.map((column) => average(scores.map(column.read)));

const renderRow = (cells: string[]): string => `| ${cells.join(" | ")} |`;

const renderMeans = (means: (number | undefined)[]): string[] => columns.map((column, index) => column.show(means[index]));

const isFinished = (score: RunScore): boolean => !score.flags.some((flag) => incomplete_flags.has(flag));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제 합계
//
// @desc  과제마다의 평균을 더해 반환하며, 값이 없는 과제가 있는 열은 undefined입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const sumMeans = (rows: (number | undefined)[][]): (number | undefined)[] =>
	columns.map((_column, index) => {
		const mean = average(rows.map((row) => row[index]));

		return mean === undefined ? undefined : mean * rows.length;
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 자리를 고르는 방법
//
// @desc     목록에서 size개를 고르는 모든 방법의 합을 반환합니다.
// @example  ([1, 2, 4], 2) → [3, 5, 6]
// -----------------------------------------------------------------------------------------------------------------------------------------
const sumChoices = (values: number[], size: number): number[] => {
	if (size === 0) return [0];
	if (values.length < size) return [];

	const [first = 0, ...rest] = values;

	return [...sumChoices(rest, size - 1).map((sum) => first + sum), ...sumChoices(rest, size)];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 과제 하나의 두 판
//
// before  앞 판의 실행마다의 값입니다.
// after   뒤 판의 실행마다의 값입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface TaskValues {
	before: number[];
	after: number[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 판의 순열 검정
//
// @desc        과제 합계의 차이와, 과제마다 판의 표시를 바꾼 경우 그 이상의 차이가 나오는 비율 p를 반환합니다.
// @constraint  판의 표시는 과제 안에서만 바꾸며, 차이의 방향은 따지지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const testDifference = (tasks: TaskValues[]): {difference: number; p: number} => {
	const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
	const difference = total(tasks.map((task) => total(task.after) / task.after.length - total(task.before) / task.before.length));
	const choices = tasks.map((task) => {
		const values = [...task.before, ...task.after];

		return sumChoices(values, task.after.length).map((sum) => sum / task.after.length - (total(values) - sum) / task.before.length);
	});
	const labelings = choices.reduce((count, differences) => count * differences.length, 1);
	const drawSum = () => choices.reduce((sum, differences) => sum + (differences[Math.floor(Math.random() * differences.length)] ?? 0), 0);
	const sums =
		labelings <= exact_labeling_max
			? choices.reduce((sums, differences) => sums.flatMap((sum) => differences.map((value) => sum + value)), [0])
			: [difference, ...Array.from({length: sample_count}, drawSum)];
	const extreme = sums.filter((sum) => Math.abs(sum) >= Math.abs(difference) - float_tolerance).length;

	return {difference, p: extreme / sums.length};
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 두 판의 비교 표
//
// @desc        판이 둘이면 열마다 과제 합계의 차이, p, 흔들림보다 큰지를 Markdown 표의 줄로 반환합니다.
// @constraint  두 판에 모두 끝난 실행이 있는 과제만 비교하며, 값이 빠진 실행이 있는 열은 비교하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const renderComparison = (versions: RunScore[][], labels: string[]): string[] => {
	const [before = [], after = []] = versions.map((scores) => scores.filter(isFinished));
	const tasks = [...new Set(before.map((score) => score.task))].filter((task) => after.some((score) => score.task === task));
	if (versions.length !== 2 || tasks.length === 0) return [];

	const rows = columns.slice(0, -1).map((column) => {
		const isMissing = [...before, ...after].some((score) => tasks.includes(score.task) && column.read(score) === undefined);
		if (isMissing) return renderRow([column.head, "-", "-", "-"]);

		const readTask = (runs: RunScore[], task: string) =>
			runs.filter((score) => score.task === task).flatMap((score) => column.read(score) ?? []);
		const result = testDifference(tasks.map((task) => ({before: readTask(before, task), after: readTask(after, task)})));

		return renderRow([column.head, column.show(result.difference), result.p.toPrecision(2), result.p < noise_level ? "예" : "아니요"]);
	});

	return [
		"",
		`과제 ${tasks.length}개의 합계에서 \`${labels[1]}\`의 값에서 \`${labels[0]}\`의 값을 뺀 차이`,
		"",
		renderRow(["값", "차이", "p", "흔들림보다 큼"]),
		renderRow(["---", "---", "---", "---"]),
		...rows,
	];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 폴더의 점수 합치기
//
// @desc  폴더를 차례로 합치며, 판, 커밋, 과제가 같은 실행은 뒤 폴더의 실행으로 바꿉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const mergeScores = (folders: RunScore[][]): RunScore[] => {
	const groupRuns = (scores: RunScore[]) =>
		scores.reduce((groups, score) => {
			const key = `${score.version} ${score.commit} ${score.task}`;

			return groups.set(key, (groups.get(key) ?? []).concat(score));
		}, new Map<string, RunScore[]>());
	const merged = new Map(folders.flatMap((scores) => [...groupRuns(scores)]));

	return [...merged.values()].flat();
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 결과 표의 작성
//
// @desc        판과 과제의 평균, 과제가 둘 이상이면 판마다의 과제 합계, 판이 둘이면 두 판의 비교를 Markdown 표로 반환합니다.
// @constraint  검사의 위반과 리뷰의 위반은 더하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const renderReport = (scores: RunScore[]): string => {
	const readLabel = (score: RunScore) => (score.commit === undefined ? score.version : `${score.version} (${score.commit})`);
	const labels = [...new Set(scores.map(readLabel))];
	const tasks = [...new Set(scores.map((score) => score.task))];

	const lines = labels.flatMap((label) => {
		const own = scores.filter((score) => readLabel(score) === label);

		const rows = tasks.flatMap((task) => {
			const runs = own.filter((score) => score.task === task);
			const finished = runs.filter(isFinished);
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

	const versions = labels.map((label) => scores.filter((score) => readLabel(score) === label));

	return [renderRow(table_head), renderRow(table_head.map(() => "---")), ...lines, ...renderComparison(versions, labels)].join("\n");
};
