// ----------------------------------------------------------------------------------------
// 설계서 Scenarios 표와 Playwright 테스트 제목 대조
//
//   사용법
//      `node script/blueprint/check-scenarios.mjs <설계서>`를 프로젝트 루트에서
//      실행합니다.
//
//   표 찾기
//      이름 줄 **`<테스트 파일>` 시나리오** 아래 표를 그 테스트 파일과 대조합니다.
//      행은 `| ID | 구역 | 태그 | 시나리오 |` 꼴이고 태그는 쉼표로 잇습니다.
//
//   불일치
//      한쪽에만 있는 ID, 다른 문장과 태그, 시나리오 표에 없는 ID를 가리키는 줄을 잡습니다.
// ----------------------------------------------------------------------------------------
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
		if (row[key] !== test[key]) {
			problems.push(`${id} ${key}: 설계서 "${row[key]}", 테스트 "${test[key]}"`);
		}
	}
}

for (const id of docRows.keys()) {
	if (!testRows.has(id)) {
		problems.push(`${id} 테스트에 없음`);
	}
}

for (const [id] of doc.matchAll(/\b[A-Z]+-\d{3}\b/g)) {
	if (!docRows.has(id)) {
		problems.push(`${id} 시나리오 표에 없음`);
	}
}

console.info(problems.length > 0 ? [...new Set(problems)].join("\n") : `${docPath}: 시나리오 ${docRows.size}개, 테스트와 일치`);
process.exit(problems.length > 0 ? 1 : 0);
