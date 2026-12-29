// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서와 테스트의 시나리오 대조
//
// @desc        설계서의 시나리오 표와 테스트의 제목을 대조하며, 일치하지 않는 항목을 출력합니다.
// @constraint  프로젝트의 루트에서 node script/blueprint/check-scenarios.mjs <설계서>로 실행합니다.
// @constraint  시나리오 표의 행은 | ID | 구역 | 태그 | 시나리오 | 형식이며, 태그는 쉼표로 구분합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
import {readFileSync} from "node:fs";

const [docPath] = process.argv.slice(2);
const doc = readFileSync(docPath, "utf8");
const docRows = new Map();
const testRows = new Map();
let testFile = null;

for (const line of doc.split("\n")) {
	if (line.startsWith("**")) {
		const name = /^\*\*`(.+\.spec\.ts)` 시나리오\*\*$/.exec(line);

		testFile = name === null ? null : name[1];
		continue;
	}

	const cells = line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim());

	if (testFile !== null && cells.length === 4 && /^[A-Z]+-\d{3}$/.test(cells[0])) {
		docRows.set(cells[0], {file: testFile, tags: cells[2], title: cells[3]});
	}
}

for (const file of new Set([...docRows.values()].map((row) => row.file))) {
	const source = readFileSync(file, "utf8");

	for (const match of source.matchAll(/test(?:\.fail|\.fixme)?\(\s*(["'])\[([A-Z]+-\d+)\] (.+?)\1,\s*\{\s*tag:\s*(\[[^\]]*\]|["'][^"']*["'])/g)) {
		const tags = [...match[4].matchAll(/@([\w-]+)/g)].map((tag) => tag[1]).join(", ");

		testRows.set(match[2], {file, tags, title: match[3]});
	}
}

const problems = [];

for (const [id, test] of testRows) {
	const row = docRows.get(id);
	if (row === undefined) {
		problems.push(`${id} 설계서에 없음`);
		continue;
	}

	for (const key of ["file", "title", "tags"]) {
		if (row[key] !== test[key]) problems.push(`${id} ${key}: 설계서 "${row[key]}", 테스트 "${test[key]}"`);
	}
}

for (const id of docRows.keys()) {
	if (!testRows.has(id)) problems.push(`${id} 테스트에 없음`);
}

for (const [id] of doc.matchAll(/\b[A-Z]+-\d{3}\b/g)) {
	if (!docRows.has(id)) problems.push(`${id} 시나리오 표에 없음`);
}

console.info(problems.length > 0 ? [...new Set(problems)].join("\n") : `${docPath}: 시나리오 ${docRows.size}개, 테스트와 일치`);
process.exit(problems.length > 0 ? 1 : 0);
