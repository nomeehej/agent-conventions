import {existsSync, readdirSync, readFileSync} from "node:fs";
import {basename, dirname, join} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계 문서 검사
//
// 링크, 문서 색인, 질의 꼴, 추천 하나, 서술 어미, 열린 질의 수, 표 칸 수를 검사한다.
// 링크는 문서와 그림 파일이 대소문자까지 같게 있는지, `#` 앵커가 그 문서의 제목이나
// id에 있는지 본다. 코드 블록과 코드 글자 안의 링크와 제목은 보지 않는다.
// 제목 앵커는 GitHub처럼 만든다. 같은 제목이 다시 나오면 `-1`, `-2`를 붙인다.
//
// [Orders table](screen/orders.md#orders-table) → 통과
// [Orders](screen/Orders.md) → "overview.md 없는 파일 screen/Orders.md"
// ----------------------------------------------------------------------------------------
const root = "docs/design";
const listDocs = (dir) => {
	return existsSync(`${root}/${dir}`) ? readdirSync(`${root}/${dir}`).map((name) => `${dir}/${name}`) : [];
};
const files = [...["README.md", "overview.md", "shared.md", "questions.md"].filter((file) => existsSync(`${root}/${file}`)), ...listDocs("screen"), ...listDocs("change")];
const docs = new Map(files.map((file) => [file, readFileSync(`${root}/${file}`, "utf8").replace(/\r\n/g, "\n")]));
const openStatus = /<code>(Needs answer|Waiting on BE|Waiting on plan|User decides)<\/code><\/summary>$/;
const closedStatus = /<code>(As recommended|Per Figma|Per demo|Per spec|Per capture|Dev decision|User|Done|Kept|Rejected|N\/A|Moved) \d{4}-\d{2}-\d{2}<\/code><\/summary>$/;
const problems = [];

const withoutFences = (text) => text.replace(/^```[\s\S]*?^```/gm, "");
const slug = (heading) => heading.trim().toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
const exists = (path) => existsSync(path) && readdirSync(dirname(path)).includes(basename(path));
const anchors = new Map(
	[...docs].map(([file, text]) => {
		const seen = new Map();
		const headings = [...withoutFences(text).matchAll(/^#{1,6} (.+)$/gm)].map((match) => {
			const base = slug(match[1]);
			const count = seen.get(base) ?? 0;
			seen.set(base, count + 1);
			return count === 0 ? base : `${base}-${count}`;
		});
		return [file, new Set([...headings, ...[...text.matchAll(/\s(?:id|name)="([^"]+)"/g)].map((match) => match[1])])];
	}),
);
for (const [file, text] of docs) {
	for (const match of withoutFences(text).replace(/`[^`\n]*`/g, "").matchAll(/\]\(([^)\s]+)\)|\s(?:src|href)="([^"]+)"/g)) {
		const target = match[1] ?? match[2];
		if (/^[a-z]+:/.test(target)) {
			continue;
		}
		const [path, anchor] = target.split("#");
		const linked = path === "" ? file : join(dirname(file), path);
		if (!exists(`${root}/${linked}`)) {
			problems.push(`${file} 없는 파일 ${target}`);
		} else if (anchor && anchors.has(linked) && !anchors.get(linked).has(decodeURIComponent(anchor))) {
			problems.push(`${file} 없는 앵커 ${target}`);
		}
	}
}

const unlisted = files.filter((file) => file !== "README.md" && !(docs.get("README.md") ?? "").includes(`](${file}`));
if (unlisted.length > 0) {
	problems.push(`README.md 색인에 없는 문서 ${unlisted.join(", ")}`);
}

// ----------------------------------------------------------------------------------------
// 접기와 질의
//
// 접기는 `<details>` 줄, `<summary>` 줄, 빈 줄로 시작하고 `</details>`로 닫는다.
// 빈 줄이 없으면 GitHub가 접기 안의 표와 목록을 원문으로 보여 준다.
// `<summary>` 줄은 HTML이라 백틱, 링크, `**`가 적용되지 않는다.
// id가 있는 접기가 질의다.
// ----------------------------------------------------------------------------------------
const cards = [];
for (const [file, text] of docs) {
	const closes = text.match(/^<\/details>$/gm)?.length ?? 0;
	const folds = [...text.matchAll(/^<details\b([^>]*)>\n(.*)\n(.*)$/gm)];
	if (folds.length !== (text.match(/<details\b/g)?.length ?? 0) || folds.length !== closes) {
		problems.push(`${file} 접기 줄 꼴이나 여닫기 수가 맞지 않음: 여는 ${folds.length}, 닫는 ${closes}`);
	}
	for (const fold of folds) {
		const [opening, attributes, summary, blank] = fold;
		const body = text.slice(fold.index + opening.length, text.indexOf("\n</details>", fold.index));
		if (!/^<summary>.+<\/summary>$/.test(summary) || blank !== "" || body.includes("<details") || /`|\*\*|\]\(/.test(summary)) {
			problems.push(`${file} 접기 꼴: <details${attributes}> ${summary}`);
		}
		const id = /\sid="([^"]+)"/.exec(attributes)?.[1];
		if (id !== undefined) {
			cards.push({file, anchor: id, id: id.toUpperCase(), title: summary, body});
		}
	}
}
const ids = cards.map((card) => card.id);
const duplicated = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicated.length > 0) {
	problems.push(`번호 중복 ${duplicated.join(", ")}`);
}

for (const card of cards) {
	if (!/^[dqbr]\d+$/.test(card.anchor) || !card.title.startsWith(`<summary><b>${card.id}</b> `) || !(openStatus.test(card.title) || closedStatus.test(card.title))) {
		problems.push(`${card.file} ${card.id} 질의 제목 꼴: ${card.title}`);
	}
	const picks = card.body.split("img/star.svg").length - 1;
	if (/^\| Option \|/m.test(card.body) && picks !== 1) {
		problems.push(`${card.id} 추천 ${picks}`);
	}
}

for (const [file, text] of docs) {
	const prose = text.split("\n").filter((line) => !line.startsWith("|") && /[가-힣]다\.?$/.test(line) && !/마다\.?$/.test(line));
	if (prose.length > 0) {
		problems.push(`${file} 서술 어미 ${prose.length}`, ...prose);
	}

	let columns = 0;
	for (const line of text.split("\n")) {
		const count = line.startsWith("|") ? line.split(/(?<!\\)\|/).length - 2 : 0;
		if (count > 0 && columns > 0 && count !== columns) {
			problems.push(`${file} 표 칸 ${count} ≠ 머리 ${columns}: ${line.slice(0, 60)}`);
		}
		columns = count > 0 && columns === 0 ? count : count > 0 ? columns : 0;
	}

	const open = cards.filter((card) => card.file === file && openStatus.test(card.title)).map((card) => card.id);
	const stated = text.match(/^열린 것 (\d+)개|^열린 것 없음/m);
	if (stated && Number(stated[1] ?? 0) !== open.length) {
		problems.push(`${file} 열린 것 ${stated[1] ?? 0} ≠ 질의 ${open.length}`);
	}

	const row = (docs.get("questions.md") ?? "").split("\n").find((line) => line.startsWith(`| [`) && line.includes(`(${file}#questions)`));
	const listed = row ? [...row.split("|")[2].matchAll(/\[([DQBR]\d+)\]\(([^)#]+)#/g)].filter((match) => match[2] === file).map((match) => match[1]) : open;
	if (listed.join() !== open.join()) {
		problems.push(`${file} questions.md 열린 번호 ${listed.join(", ") || "없음"} ≠ 질의 ${open.join(", ") || "없음"}`);
	}
}

console.log(problems.length > 0 ? problems.join("\n") : "검사 통과");
process.exit(problems.length > 0 ? 1 : 0);
