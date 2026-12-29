import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkScript = path.join(repoDir, "skill", "blueprint", "check.mjs");
const sampleDir = path.join(repoDir, "skill", "blueprint", "sample", "docs", "design");
const checkTimeoutMs = 30_000;

const runCheck = (...args: string[]) => spawnSync(process.execPath, [checkScript, ...args], {encoding: "utf8", timeout: checkTimeoutMs});

const project = `# Coupon project

## Domain

### Roles
`;

const screen = `# Coupon screen

**목차**

- [Plan](#plan): 구현 단계
- [Questions](#questions): 질의
  - [open-one](#open-one): 미결 질의.
  - [done-one](#done-one): 답변 완료 질의.
- [Screen](#screen): 화면
  - [Loading, empty and errors](#loading-empty-and-errors): 상태별 화면
- [Check](#check): 완료 기준
  - [Scenarios](#scenarios): 시나리오

## Plan

기본값은 A입니다. Fallback [open-one](#open-one). 역할은 [project.md Roles](project.md#roles)를 따르고 검사는 CPL-001입니다.

닫힌 질의는 [done-one](#done-one)이고 \`items[0]\`, \`<br>\`, \`a~b~c\`는 코드입니다. \\[대괄호\\]와 <https://example.com>도 그대로 둡니다.

**구현 단계**

| 단계 | 선행 단계 | 상태 |
| --- | --- | --- |
| 1 | - | Done |
| 2 | 1 | Ready |

**파일 구성**

\`\`\`text
src/page/coupons/
├── coupons-page.tsx   # [진입] <main>
└── coupons-table.tsx  # 표
---
\`\`\`

## Questions

### open-one

> 기본값은 무엇입니까?

![Figma 12-08의 조건 줄](img/figma-filter.png)

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 상태 | Needs answer |
| Fallback | A |
| 영향 범위 | [Plan](#plan) |
|  | [Loading, empty and errors](#loading-empty-and-errors) |

### done-one

**질의 정보**

| 항목 | 내용 |
| --- | --- |
| 상태 | As recommended 2026-12-04 |

## Screen

### Loading, empty and errors

- [ ] 4~20자, \`10~20\`, 1 ~ 2, 3 ~ 4
- [전달문](<material/12-08 전달문.txt>)

## Check

### Scenarios

**시나리오**

| ID | 시나리오 |
| --- | --- |
| CPL-001 | \`a\\|b\` 목록이 표시됩니다 |
`;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 설계서 폴더의 준비
//
// @desc  설계서의 파일을 임시 폴더에 저장하여 run에 전달하며, 실행이 끝난 후 폴더를 삭제합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const withFolder = (files: Record<string, string>, run: (dir: string) => void): void => {
	const dir = mkdtempSync(path.join(tmpdir(), "blueprint-"));

	try {
		for (const [name, text] of Object.entries({"img/figma-filter.png": "", "material/12-08 전달문.txt": "", ...files})) {
			mkdirSync(path.dirname(path.join(dir, name)), {recursive: true});
			writeFileSync(path.join(dir, name), text);
		}

		run(dir);
	} finally {
		rmSync(dir, {recursive: true, force: true});
	}
};

test("a clean design document passes with its summary", () => {
	withFolder({"project.md": project, "screen.md": screen}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
		assert.match(result.stdout, /문제 0/);
		assert.match(result.stdout, /미결 질의 1\n {4}open-one {2}Needs answer/);
		assert.match(result.stdout, /Fallback 표시 1\n {4}\d+ {2}\[open-one\]/);
		assert.match(result.stdout, / {4}2 {2}Ready {2}선행 1/);
	});
});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 견본의 한 곳을 바꾼 설계서
//
// from      견본에서 바꿀 글입니다.
// to        from의 자리에 넣을 글입니다.
// expected  모두 출력되어야 하는 문제입니다.
// only      참인 경우, expected에 없는 문제는 출력되지 않아야 합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface BrokenCase {
	name: string;
	from: string;
	to: string;
	expected: RegExp[];
	only?: boolean;
}

const brokenCases: BrokenCase[] = [
	{name: "trailing space", from: "역할은 ", to: "끝 \n역할은 ", expected: [/줄 끝에 공백/], only: true},
	{name: "missing title", from: "# Coupon screen\n\n", to: "", expected: [/screen\.md:1 {2}첫 줄이 문서 제목/], only: true},
	{name: "second title", from: "## Screen\n", to: "# Again\n\n## Screen\n", expected: [/문서 제목 'Again': 파일에 하나만 둠/], only: true},
	{
		name: "fourth level",
		from: "**구현 단계**",
		to: "#### 구현 단계",
		expected: [/제목 '구현 단계': ###까지만 씀/, /표 앞에 이름 줄 \*\*이름\*\*이 없음/],
	},
	{
		name: "numbered heading",
		from: "## Screen\n",
		to: "## V. Screen\n",
		expected: [/제목 'V\. Screen': 번호를 뺌/, /목차 'Screen': 이름과 단계가 같은 제목이 없음/],
	},
	{name: "repeated section name", from: "### Scenarios", to: "### plan", expected: [/절 이름 'plan': \d+줄에 이미 있음/]},
	{name: "rule line", from: "## Screen\n", to: "---\n\n## Screen\n", expected: [/가로줄이나 밑줄 제목/], only: true},
	{name: "html tag", from: "기본값은 A입니다.", to: "기본값은 A입니다.<br>", expected: [/HTML 태그 <br>/], only: true},
	{name: "id in angle brackets", from: "기본값은 A입니다.", to: "기본값은 <id>입니다.", expected: [/HTML 태그 <id>/], only: true},
	{
		name: "strikethrough by tildes",
		from: "기본값은 A입니다.",
		to: "10~20, 30~40입니다.",
		expected: [/물결표 둘 사이가 취소선/],
		only: true,
	},
	{name: "bracket name", from: "기본값은 A입니다.", to: "[Filter bar] 참고.", expected: [/\[Filter bar\]: 주소가 없는 대괄호/], only: true},
	{
		name: "missing anchor",
		from: "(#done-one)이고",
		to: "(#done-two)이고",
		expected: [/\[done-one\]\(#done-two\): screen\.md에 그 앵커의 제목이 없음/],
		only: true,
	},
	{
		name: "link text of another name",
		from: "[done-one](#done-one)이고",
		to: "[open-one](#done-one)이고",
		expected: [/링크 글자가 절 이름과 다름 \(done-one\)/],
		only: true,
	},
	{
		name: "missing section in another file",
		from: "project.md#roles",
		to: "project.md#rolez",
		expected: [/project\.md에 그 앵커의 제목이 없음/],
		only: true,
	},
	{
		name: "file name left out of the text",
		from: "[project.md Roles]",
		to: "[Roles]",
		expected: [/링크 글자가 절 이름과 다름 \(project\.md Roles\)/],
		only: true,
	},
	{
		name: "missing file",
		from: "(project.md#roles)",
		to: "(missing.md#roles)",
		expected: [/\(missing\.md#roles\): 가리키는 파일이 없음/],
		only: true,
	},
	{
		name: "missing figure",
		from: "img/figma-filter.png",
		to: "img/none.png",
		expected: [/\(img\/none\.png\): 가리키는 파일이 없음/],
		only: true,
	},
	{name: "figure without text", from: "![Figma 12-08의 조건 줄]", to: "![]", expected: [/그림의 대체 글이 없음/], only: true},
	{name: "fence without language", from: "```text", to: "```", expected: [/코드 블록에 언어가 없음/], only: true},
	{
		name: "fence without name line",
		from: "**파일 구성**\n\n",
		to: "",
		expected: [/코드 블록 앞에 이름 줄 \*\*이름\*\*이 없음/],
		only: true,
	},
	{name: "open fence", from: "---\n```\n", to: "---\n", expected: [/코드 블록이 닫히지 않음/]},
	{name: "table without name line", from: "**구현 단계**\n\n", to: "", expected: [/표 앞에 이름 줄 \*\*이름\*\*이 없음/], only: true},
	{name: "table without blank lines", from: "**시나리오**\n\n", to: "**시나리오**\n", expected: [/표 앞에 빈 줄이 없음/], only: true},
	{
		name: "text right after a table",
		from: "| 2 | 1 | Ready |\n",
		to: "| 2 | 1 | Ready |\n끝\n",
		expected: [/표 뒤에 빈 줄이 없음/],
		only: true,
	},
	{
		name: "table without delimiter row",
		from: "| ID | 시나리오 |\n| --- | --- |\n",
		to: "| ID | 시나리오 |\n",
		expected: [/표 머리 아래에 \| --- \| 줄이 없음/],
	},
	{name: "empty cell", from: "| 1 | - | Done |", to: "| 1 |  | Done |", expected: [/빈 칸\. 값이 없으면 `-`를 적음/], only: true},
	{
		name: "continuation without an item",
		from: "| 1 | - | Done |",
		to: "|  | - | Done |",
		expected: [/첫 행의 첫 칸이 비어 이어질 항목이 없음/],
	},
	{name: "empty row", from: "| 2 | 1 | Ready |", to: "| 2 | 1 | Ready |\n|  |  |  |", expected: [/모든 칸이 빈 행/], only: true},
	{
		name: "closed question",
		from: "Fallback [open-one](#open-one)",
		to: "Fallback [done-one](#done-one)",
		expected: [/Fallback \[done-one\]: 닫힌 질의 \(As recommended 2026-12-04\)/, /미결 질의 \[open-one\]: Fallback 행이 있는데/],
		only: true,
	},
	{
		name: "unknown question",
		from: "Fallback [open-one](#open-one)",
		to: "Fallback [nobody](#nobody)",
		expected: [/Fallback \[nobody\]: 그 id의 질의 카드가 없음/, /미결 질의 \[open-one\]/],
		only: true,
	},
	{
		name: "repeated scenario",
		from: "목록이 표시됩니다 |\n",
		to: "목록이 표시됩니다 |\n| CPL-001 | 목록이 표시됩니다 |\n",
		expected: [/시나리오 CPL-001: screen\.md:\d+에 이미 있음/],
		only: true,
	},
	{name: "unknown scenario", from: "CPL-001입니다", to: "CPL-009입니다", expected: [/시나리오 CPL-009: Scenarios 표에 없음/], only: true},
	{
		name: "ready stage behind an open one",
		from: "| 1 | - | Done |",
		to: "| 1 | - | Ready |",
		expected: [/단계 2 \(Ready\): 선행 단계 1의 상태가 Done이 아님 \(Ready\)/],
		only: true,
	},
	{
		name: "heading missing in the contents",
		from: "  - [Scenarios](#scenarios): 시나리오\n",
		to: "",
		expected: [/제목 'Scenarios': 목차에 없음/],
		only: true,
	},
	{
		name: "contents row without a heading",
		from: "- [Check](#check)",
		to: "- [Extra](#extra): 없음\n- [Check](#check)",
		expected: [/목차 'Extra': 이름과 단계가 같은 제목이 없음/],
		only: true,
	},
	{
		name: "contents row at another level",
		from: "  - [Scenarios](#scenarios)",
		to: "- [Scenarios](#scenarios)",
		expected: [/목차 'Scenarios': 이름과 단계가 같은 제목이 없음/],
		only: false,
	},
	{
		name: "contents out of order",
		from: "- [Plan](#plan): 구현 단계\n- [Questions](#questions): 질의\n",
		to: "- [Questions](#questions): 질의\n- [Plan](#plan): 구현 단계\n",
		expected: [/screen\.md:5 {2}목차 'Questions': 본문의 제목과 순서가 다름/],
		only: true,
	},
];

for (const {name, from, to, expected, only} of brokenCases) {
	test(`the check reports: ${name}`, () => {
		assert.ok(screen.includes(from), `the clean document has no "${from}"`);
		withFolder({"project.md": project, "screen.md": screen.replace(from, to)}, (dir) => {
			const result = runCheck(dir);

			assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
			assert.equal(result.stderr, "");
			for (const pattern of expected) assert.match(result.stdout, pattern);
			if (only) assert.match(result.stdout, new RegExp(`^문제 ${expected.length}$`, "m"), result.stdout);
		});
	});
}

test("a question id used in two files is reported", () => {
	withFolder({"copy.md": screen, "project.md": project, "screen.md": screen}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.match(result.stdout, /screen\.md:\d+ {2}질의 id 'open-one': copy\.md:\d+에 이미 있음/);
	});
});

test("a question of the project file can be marked in a screen file", () => {
	const question =
		"\n## Questions\n\n### list-state\n\n**질의 정보**\n\n| 항목 | 내용 |\n| --- | --- |\n| 상태 | Needs answer |\n| Fallback | A |\n";
	const marked = screen.replace("역할은 ", "주소는 Fallback [project.md list-state](project.md#list-state). 역할은 ");

	withFolder({"project.md": `${project}${question}`, "screen.md": marked}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
		assert.match(result.stdout, /Fallback 표시 2/);
	});
});

test("a stage row with a missing cell is reported and skipped without a crash", () => {
	withFolder({"project.md": project, "screen.md": screen.replace("| 2 | 1 | Ready |", "| 2 |")}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.equal(result.stderr, "");
		assert.match(result.stdout, /표의 칸 수가 표 머리와 다름 \(표 머리 3칸, 이 행 1칸\)/);
		assert.match(result.stdout, /구현 단계 0\n\n문제/);
	});
});

test("a BOM is dropped and CRLF line ends are one problem", () => {
	withFolder({"project.md": project, "screen.md": `\uFEFF${screen.replaceAll("\n", "\r\n")}`}, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1);
		assert.match(result.stdout, /^문제 1\n {2}screen\.md:1 {2}줄바꿈이 CRLF/m);
	});
});

test("the check fails on a missing folder, a file, a folder without Markdown files and an unknown flag", () => {
	assert.equal(runCheck(path.join(tmpdir(), "no-such-blueprint-folder")).status, 1);
	withFolder({"notes.txt": "notes\n"}, (dir) => assert.equal(runCheck(dir).status, 1));
	assert.equal(runCheck().status, 1);
	withFolder({"project.md": project, "screen.md": screen}, (dir) => {
		const file = runCheck(path.join(dir, "screen.md"));
		const flag = runCheck(dir, "--align");

		assert.equal(file.status, 1);
		assert.match(file.stderr, /^[^\n]*폴더가 아님[^\n]*\n$/);
		assert.equal(flag.status, 1);
		assert.match(flag.stderr, /알 수 없는 옵션 --align/);
	});
});

test("the sample design documents pass with a summary per file", () => {
	const result = runCheck(sampleDir);

	assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
	assert.match(result.stdout, /^문제 0$/m);
	assert.match(result.stdout, /^project\.md {2}관리자 콘솔 쿠폰 관리 프로젝트 설계서$/m);
	assert.match(result.stdout, /^coupon-list\.md {2}쿠폰 목록 화면 설계서$/m);
	assert.match(result.stdout, /^coupon-form\.md {2}쿠폰 등록 화면 설계서$/m);
});
