import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkScript = path.join(repoDir, "skill", "blueprint", "check.mjs");
const sampleDir = path.join(repoDir, "skill", "blueprint", "sample", "docs", "design");
const checkTimeoutMs = 30_000;
const inner = 118;

const runCheck = (...args: string[]) => spawnSync(process.execPath, [checkScript, ...args], {encoding: "utf8", timeout: checkTimeoutMs});

// ----------------------------------------------------------------------------------------
// 제목 상자
//
// 제목은 ASCII만 써서 `length`가 칸 수다. 왼쪽 여백은 남는 칸의 절반을 내림한 값이다.
// 문서 제목은 아홉 줄, 대분류는 일곱 줄, 중분류는 다섯 줄이다.
// ----------------------------------------------------------------------------------------
const titleBox = (title: string, level: "doc" | "major" | "middle"): string => {
	const left = Math.floor((inner - title.length) / 2);
	const [edge, side] = level === "middle" ? [`+${"-".repeat(inner)}+`, "|"] : ["=".repeat(inner + 2), "="];
	const blank = `${side}${" ".repeat(inner)}${side}`;
	const middle = `${side}${" ".repeat(left)}${title.padEnd(inner - left)}${side}`;
	const rows = {doc: [edge, edge, blank, blank, middle, blank, blank, edge, edge], major: [edge, blank, blank, middle, blank, blank, edge]};
	return (level === "middle" ? [edge, blank, middle, blank, edge] : rows[level]).join("\n");
};

const project = [titleBox("Coupon project", "doc"), "", titleBox("I. DOMAIN", "major"), "", titleBox("I.1 Roles", "middle"), ""].join("\n");

const screen = `${titleBox("Coupon screen", "doc")}


[ 목차 ]

+-------+-----------+
| 번호  | 절        |
+=======+===========+
| I     | Plan      |
| II    | Questions |
| II.1  | open-one  |
| II.2  | done-one  |
| III   | Check     |
| III.1 | Scenarios |
+-------+-----------+


${titleBox("I. PLAN", "major")}


[ 설명 ]

기본값은 A입니다. Fallback [open-one]. 역할은 \`project.txt\` [Roles]를 따르고 검사는 CPL-001입니다.
닫힌 질의는 [done-one]이고 \`items[0]\`은 참조가 아닙니다.
+3일 연장과 +1일 유예는 함께 적용합니다.
| 세로줄로 시작하는 문장도 표가 아닙니다.


[ 구현 단계 ]

2단계는 1단계 뒤에 시작합니다.

+------+-----------+-------+
| 단계 | 선행 단계 | 상태  |
+======+===========+=======+
| 1    | -         | Done  |
| 2    | 1         | Ready |
+------+-----------+-------+


[ 파일 구성 ]

    src/page/coupons/
    |--  coupons-page.tsx   [진입]
    \`-- coupons-table.tsx  표


${titleBox("II. QUESTIONS", "major")}


${titleBox("II.1 open-one", "middle")}

[ 질의 정보 ]

+----------+--------------+
| 항목     | 내용         |
+==========+==============+
| 상태     | Needs answer |
| Fallback | A            |
+----------+--------------+


${titleBox("II.2 done-one", "middle")}

[ 질의 정보 ]

+------+---------------------------+
| 항목 | 내용                      |
+======+===========================+
| 상태 | As recommended 2026-12-04 |
+------+---------------------------+


${titleBox("III. CHECK", "major")}


${titleBox("III.1 Scenarios", "middle")}

[ 시나리오 ]

+---------+-----------------+
| ID      | 시나리오        |
+=========+=================+
| CPL-001 | 목록이 표시된다 |
+---------+-----------------+
`;

// ----------------------------------------------------------------------------------------
// 임시 폴더
//
// `files`의 이름과 글로 설계서를 쓴 뒤 `run`에 폴더를 건넨다. 끝나면 폴더를 지운다.
// ----------------------------------------------------------------------------------------
const withFolder = (files: Record<string, string>, run: (dir: string) => void): void => {
	const dir = mkdtempSync(path.join(tmpdir(), "blueprint-"));

	try {
		for (const [name, text] of Object.entries(files)) writeFileSync(path.join(dir, name), text);
		run(dir);
	} finally {
		rmSync(dir, {recursive: true, force: true});
	}
};

test("a clean design document passes with its summary", () => {
	withFolder({"project.txt": project, "screen.txt": screen}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
		assert.match(result.stdout, /문제 0/);
		assert.match(result.stdout, /미결 질의 1\n {4}open-one {2}Needs answer/);
		assert.match(result.stdout, /Fallback 표시 1\n {4}\d+ {2}\[open-one\]/);
		assert.match(result.stdout, / {4}2 {2}Ready {2}선행 1/);
	});
});

test("the check finds every problem class in one broken document", () => {
	const broken = screen
		.replace(titleBox("III.1 Scenarios", "middle"), titleBox("III.1 plan", "middle"))
		.replace(titleBox("II.1 open-one", "middle"), "+----+\n| II.1 open-one |\n+----+")
		.replace("| 1    | -         | Done  |", "| 1    | -         | Ready |")
		.replace("| 2    | 1         | Ready |", "| 2    | 1  | Ready |")
		.replace("| CPL-001 | 목록이 표시된다 |", "| CPL-001 | 목록이 표시된다 |\n| CPL-001 | 목록이 표시된다 |")
		.replace(
			"기본값은 A입니다. Fallback [open-one].",
			"기본값은 A입니다.\nFallback [done-one], Fallback [nobody]. [Filtr bar] `missing.txt` [Roles] `project.txt` [Rolez]\nCPL-009 A → B ≤ C ≤ é 😀\n",
		)
		.concat("가".repeat(61), "\n끝 \n")
		.concat("\n[ 기타 ]\n\n+---+---+\n| a | b |\n+===+===+\n| c | d | e |\n+---+---+\n")
		.concat("\n[ 머리 없음 ]\n\n+---+---+\n| a | b |\n| c | d |\n+---+---+\n")
		.concat("\n- 목록\n\n+---+---+\n| a | b |\n+===+===+\n| c | d |\n+---+---+\n");

	withFolder({"project.txt": project, "screen.txt": broken}, (dir) => {
		const result = runCheck(dir);
		const expected = [
			/줄이 120칸을 넘음 \(122칸\)/,
			/줄 끝에 공백/,
			/칸이 어긋나는 글자 '→' \(U\+2192\)/,
			/칸이 어긋나는 글자 'é' \(U\+00E9\)/,
			/칸이 어긋나는 글자 '😀' \(U\+1F600\)/,
			/제목 상자가 120칸 가운데 맞춤이 아님/,
			/격자 표의 칸 폭이 어긋남/,
			/격자 표의 칸 수가 줄마다 다름 \(첫 줄 2칸\)/,
			/격자 표의 머리 아래에 \+===\+ 줄이 없음/,
			/격자 표 위에 이름 줄 \[ 이름 \]이 없음/,
			/절 이름 'plan': \d+줄에 이미 있음/,
			/목차 행 'III\.1 Scenarios': 제목 상자는 'III\.1 plan'/,
			/\[Filtr bar\]: 가리키는 절이 없음/,
			/`missing\.txt` \[Roles\]: 폴더에 missing\.txt 파일이 없음/,
			/`project\.txt` \[Rolez\]: project\.txt에 그 이름의 절이 없음/,
			/Fallback \[done-one\]: 닫힌 질의 \(As recommended 2026-12-04\)/,
			/Fallback \[nobody\]: 그 id의 질의 카드가 없음/,
			/미결 질의 \[open-one\]: Fallback 행이 있는데 본문에 Fallback \[open-one\] 표시가 없음/,
			/시나리오 CPL-001: screen\.txt:\d+에 이미 있음/,
			/시나리오 CPL-009: Scenarios 표에 없음/,
			/단계 2 \(Ready\): 선행 단계 1의 상태가 Done이 아님 \(Ready\)/,
		];

		assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
		for (const pattern of expected) assert.match(result.stdout, pattern);
		assert.match(result.stdout, /^ {2}screen\.txt:\d+ {2}/m);
		assert.equal(result.stdout.match(/'≤'/g)?.length, 1);
	});
});

test("the contents table reports a box without a row and a row without a box apart", () => {
	const withoutRow = screen.replace("| III.1 | Scenarios |\n", "");
	const withoutBox = screen.replace("| III.1 | Scenarios |\n", "| III.1 | Scenarios |\n| IV    | Extra     |\n");

	withFolder({"project.txt": project, "screen.txt": withoutRow}, (dir) => {
		assert.match(runCheck(dir).stdout, /제목 상자 'III\.1 Scenarios': 목차에 없음/);
	});
	withFolder({"project.txt": project, "screen.txt": withoutBox}, (dir) => {
		assert.match(runCheck(dir).stdout, /목차 행 'IV Extra': 해당 제목 상자가 없음/);
	});
});

test("a question id used in two files is reported", () => {
	withFolder({"copy.txt": screen, "project.txt": project, "screen.txt": screen}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.match(result.stdout, /screen\.txt:\d+ {2}질의 id 'open-one': copy\.txt:\d+에 이미 있음/);
	});
});

test("a stage row with a missing cell is reported and skipped without a crash", () => {
	const short = screen.replace("| 2    | 1         | Ready |", "| 2    |");

	withFolder({"project.txt": project, "screen.txt": short}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.equal(result.stderr, "");
		assert.match(result.stdout, /격자 표의 칸 수가 줄마다 다름 \(첫 줄 3칸\)/);
		assert.match(result.stdout, /구현 단계 0\n\n문제/);
	});
});

test("a BOM is dropped and CRLF line ends are one problem", () => {
	withFolder({"project.txt": project, "screen.txt": `\uFEFF${screen.replaceAll("\n", "\r\n")}`}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.match(result.stdout, /^문제 1\n {2}screen\.txt:1 {2}줄바꿈이 CRLF/m);
	});
});

// ----------------------------------------------------------------------------------------
// 맞춤
//
// 격자 줄과 상자 줄의 빈칸과 테두리를 줄인 문서는 `--align` 뒤에 원래 문서와 같아진다.
// 네 칸 들여 쓴 트리의 겹친 빈칸은 그대로다. 칸 수가 다른 표는 고치지 않고 알린다.
// ----------------------------------------------------------------------------------------
test("the align command repairs squashed tables and short boxes and leaves the rest alone", () => {
	const squash = (line: string): string =>
		/^[=+|]/.test(line) ? line.replace(/ +/g, " ").replace(/-{3,}/g, "---").replace(/={3,}/g, "===") : line;
	const squashed = screen.split("\n").map(squash).join("\n");
	const uneven = "\n[ 기타 ]\n\n+---+---+\n| a | b |\n| c  | d | e |\n+---+---+\n";

	assert.notEqual(squashed, screen);
	withFolder({"screen.txt": squashed}, (dir) => {
		const result = runCheck(dir, "--align");

		assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
		assert.equal(readFileSync(path.join(dir, "screen.txt"), "utf8"), screen);
		assert.equal(runCheck(dir, "--align").status, 0);
		assert.equal(readFileSync(path.join(dir, "screen.txt"), "utf8"), screen);
	});
	withFolder({"screen.txt": `${squashed}${uneven}`}, (dir) => {
		const result = runCheck("--align", dir);

		assert.equal(result.status, 1);
		assert.match(result.stdout, /screen\.txt:\d+ {2}칸 수가 줄마다 다른 표라 맞추지 않음/);
		assert.equal(readFileSync(path.join(dir, "screen.txt"), "utf8"), `${screen}${uneven}`);
	});
});

test("the check fails on a missing folder, a file, a folder without txt files and an unknown flag", () => {
	assert.equal(runCheck(path.join(tmpdir(), "no-such-blueprint-folder")).status, 1);
	withFolder({"notes.md": "# notes\n"}, (dir) => assert.equal(runCheck(dir).status, 1));
	assert.equal(runCheck().status, 1);
	withFolder({"screen.txt": screen}, (dir) => {
		const file = runCheck(path.join(dir, "screen.txt"));
		const flag = runCheck(dir, "--fix");

		assert.equal(file.status, 1);
		assert.match(file.stderr, /^[^\n]*폴더가 아님[^\n]*\n$/);
		assert.equal(flag.status, 1);
		assert.match(flag.stderr, /알 수 없는 옵션 --fix/);
	});
});

test("the sample design documents pass with a summary per file", () => {
	const result = runCheck(sampleDir);

	assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
	assert.match(result.stdout, /^문제 0$/m);
	assert.match(result.stdout, /^project\.txt {2}관리자 콘솔 쿠폰 관리 프로젝트 설계서$/m);
	assert.match(result.stdout, /^coupon-list\.txt {2}쿠폰 목록 화면 설계서$/m);
	assert.match(result.stdout, /^coupon-form\.txt {2}쿠폰 등록 화면 설계서$/m);
});
