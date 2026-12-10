import {existsSync, readdirSync, readFileSync} from "node:fs";
import {basename, dirname, join} from "node:path";

// ----------------------------------------------------------------------------------------
// 설계 문서 검사
//
// 링크, 문서 지도, 번호 중복, 추천 하나, 서술 어미, 열린 카드 수, 표 칸 수를 검사한다.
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
const docs = new Map(files.map((file) => [file, readFileSync(`${root}/${file}`, "utf8")]));
const openStatus = /(Needs answer|Waiting on BE|Waiting on plan|User decides)\]$/;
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
	problems.push(`README.md 지도에 없는 문서 ${unlisted.join(", ")}`);
}

const cards = [...docs].flatMap(([file, text]) => [...text.matchAll(/^:::details\[([DQBR]\d+) (.+)$/gm)].map((match) => ({file, id: match[1], title: match[2], body: text.slice(match.index, text.indexOf("\n:::\n", match.index))})));
const ids = cards.map((card) => card.id);
const duplicated = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicated.length > 0) {
	problems.push(`번호 중복 ${duplicated.join(", ")}`);
}

for (const card of cards) {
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
		problems.push(`${file} 열린 것 ${stated[1] ?? 0} ≠ 카드 ${open.length}`);
	}

	const row = (docs.get("questions.md") ?? "").split("\n").find((line) => line.startsWith(`| [`) && line.includes(`(${file}#questions)`));
	const listed = row ? [...row.split("|")[2].matchAll(/\[([DQBR]\d+)\]\(([^)#]+)#/g)].filter((match) => match[2] === file).map((match) => match[1]) : open;
	if (listed.join() !== open.join()) {
		problems.push(`${file} questions.md 열린 번호 ${listed.join(", ") || "없음"} ≠ 카드 ${open.join(", ") || "없음"}`);
	}
}

console.log(problems.length > 0 ? problems.join("\n") : "검사 통과");
process.exit(problems.length > 0 ? 1 : 0);
