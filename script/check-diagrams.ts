import {checkDiagrams, maxDiagramColumns} from "../src/check-diagrams.js";
import type {DiagramReport} from "../src/check-diagrams.js";

const reports = await checkDiagrams();
let failed = false;

const statusWidth = 8;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 흐름도의 상태 조회
//
// @desc  흐름도의 오류와 폭에 따라 출력에 표시할 상태를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const statusOf = (report: DiagramReport): string => {
	if (report.error) return `ERROR ${report.error}`;

	return report.columns > maxDiagramColumns ? "TOO WIDE" : "ok";
};

for (const report of reports) {
	const status = statusOf(report);
	failed = failed || status !== "ok";
	console.log(
		`${status.padEnd(statusWidth)} ${report.skill}/${report.ruleId} #${report.index + 1}  ${report.columns}칸 × ${report.rows}줄`,
	);
}

console.log(
	`diagrams: ${reports.length}, over ${maxDiagramColumns} columns or broken: ${reports.filter((r) => r.error || r.columns > maxDiagramColumns).length}`,
);
process.exitCode = failed ? 1 : 0;
