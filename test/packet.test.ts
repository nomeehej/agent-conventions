import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";

const repoDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packetDir = path.join(repoDir, "prototype", "blueprint-packet");
const checkScript = path.join(packetDir, "check.mjs");
const checkTimeoutMs = 30_000;

const runCheck = (dir: string) => spawnSync(process.execPath, [checkScript, dir], {encoding: "utf8", timeout: checkTimeoutMs});

test("the design packet sample passes its check script", () => {
	const result = runCheck(packetDir);

	assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
	assert.match(result.stdout, /문제 0/);
	assert.match(result.stdout, /build-filter\s+ready/);
	assert.match(result.stdout, /link-status\s+waiting {2}BE spec 대기, @api-status/);
	assert.match(result.stdout, /verify-e2e\s+blocked {2}먼저 @build-table, @link-status/);
});

// ----------------------------------------------------------------------------------------
// 견본의 복사본
//
// 견본을 임시 폴더에 복사해 `edit`으로 `coupon-list.md`를 고친 뒤 `run`에 폴더를 건넨다.
// 임시 폴더는 끝나면 지운다.
// ----------------------------------------------------------------------------------------
const withCopy = (edit: (text: string) => string, run: (dir: string, file: string) => void): void => {
	const dir = mkdtempSync(path.join(tmpdir(), "packet-"));

	try {
		cpSync(packetDir, dir, {recursive: true});

		const file = path.join(dir, "coupon-list.md");

		writeFileSync(file, edit(readFileSync(file, "utf8")));
		run(dir, file);
	} finally {
		rmSync(dir, {recursive: true, force: true});
	}
};

test("the check script reports a stale assumption, a broken reference and a ticket number is not a scenario", () => {
	const edit = (text: string): string =>
		text
			.replace("### @status-default (나)", "## 정한 것\n\n### @status-default 2026-12-11 (나 답)")
			.replace("- 역할 정의 = @project/roles", "- 역할 정의 = @project/rolez. 보드 DESIGN-013");

	withCopy(edit, (dir) => {
		const result = runCheck(dir);

		assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
		assert.match(result.stdout, /문제 2/);
		assert.match(result.stdout, /@status-default는 물을 것에 없음/);
		assert.match(result.stdout, /@project\/rolez가 가리키는 블록이 없음/);
	});
});

// ----------------------------------------------------------------------------------------
// 표 맞춤
//
// 칸 사이 공백을 한 칸으로 줄인 표는 `--align` 뒤에 견본과 같아진다.
// 칸 수가 머리와 다른 줄이 있는 표는 고치지 않는다. 고치면 넘치는 칸이 지워지기 때문이다.
// 코드 블록 안에서 `|`로 시작하는 트리 줄도 고치지 않는다.
// 세 칸 들여 쓴 표는 들여쓰기를 지키며 맞춘다.
// ----------------------------------------------------------------------------------------
test("the align command restores squashed tables and leaves fenced lines and an uneven table untouched", () => {
	const original = readFileSync(path.join(packetDir, "coupon-list.md"), "utf8");
	const squash = (line: string): string => (line.startsWith("|") ? line.replace(/ +/g, " ").replace(/-{3,}/g, "---") : line);
	const squashed = original.split("\n").map(squash).join("\n");

	withCopy(
		() => squashed,
		(dir, file) => {
			spawnSync(process.execPath, [checkScript, dir, "--align"], {encoding: "utf8", timeout: checkTimeoutMs});
			assert.equal(readFileSync(file, "utf8"), original);
		},
	);

	const fenced = `${original}\n\`\`\`text\n|-- a.tsx  진입\n\`-- b.tsx  표\n\`\`\`\n`;

	withCopy(
		() => fenced,
		(dir, file) => {
			spawnSync(process.execPath, [checkScript, dir, "--align"], {encoding: "utf8", timeout: checkTimeoutMs});
			assert.equal(readFileSync(file, "utf8"), fenced);
			assert.equal(runCheck(dir).status, 0);
		},
	);

	const indented = `${original}\n   | 항목 | 내용 |\n   | --- | --- |\n   | 경로 | a |\n`;

	withCopy(
		() => indented,
		(dir, file) => {
			spawnSync(process.execPath, [checkScript, dir, "--align"], {encoding: "utf8", timeout: checkTimeoutMs});
			assert.ok(readFileSync(file, "utf8").endsWith("\n   | 항목 | 내용 |\n   | ---- | ---- |\n   | 경로 | a    |\n"));
		},
	);

	const uneven = squashed.replace("| CPL-030 | @filter | mid |", "| CPL-030 | @filter | mid | extra |");

	withCopy(
		() => uneven,
		(dir, file) => {
			spawnSync(process.execPath, [checkScript, dir, "--align"], {encoding: "utf8", timeout: checkTimeoutMs});
			assert.match(readFileSync(file, "utf8"), /\| CPL-030 \| @filter \| mid \| extra \|/);
			assert.equal(runCheck(dir).status, 1);
		},
	);
});
