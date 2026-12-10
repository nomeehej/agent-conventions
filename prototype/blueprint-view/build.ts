import {existsSync} from "node:fs";
import {mkdir, readFile, readdir, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {checkData} from "./check.js";
import type {Facts} from "./check.js";
import type {Data, Project, Screen} from "./model.js";
import {renderPage} from "./render.js";

// ----------------------------------------------------------------------------------------
// 구조화한 설계 자료를 읽기 쉬운 HTML 한 장으로 만든다
//
// data/*.json을 읽고 모든 참조를 검사한 뒤 content/dist/prototype/blueprint-view/index.html 하나만 쓴다.
// 그림은 data URI로 넣어 열람할 때 네트워크 요청이 없다. 참조가 하나라도 풀리지 않으면 쓰지 않고 실패한다.
// ----------------------------------------------------------------------------------------
const BytesPerKb = 1024;
const here = fileURLToPath(new URL(".", import.meta.url));
const root = path.join(here, "..", "..");
const sample = path.join(root, "skill", "blueprint", "sample");
const outFile = path.join(root, "content", "dist", "prototype", "blueprint-view", "index.html");

const readJson = async <Shape>(name: string): Promise<Shape> => JSON.parse(await readFile(path.join(here, "data", name), "utf8"));
const dataUri = async (file: string, mime: string): Promise<string> => `data:${mime};base64,${(await readFile(file)).toString("base64")}`;

const project: Project = await readJson("project.json");
const screens: Screen[] = await Promise.all(project.screens.map((screen) => readJson<Screen>(`${screen.id}.json`)));
const data: Data = {project, screens};

// 디스크에 있는 사실을 모은다.
const facts: Facts = {figmaNodes: {}, files: new Set()};
const frames: Record<string, string> = {};

for (const material of project.materials) {
	const file = path.join(sample, "materials", material.file);
	if (!existsSync(file)) continue;
	facts.files.add(`materials/${material.file}`);
	if (material.id.startsWith("figma-")) {
		frames[material.id] = await readFile(file, "utf8");
		facts.figmaNodes[material.id] = new Set([...frames[material.id].matchAll(/data-figma-node="([^"]+)"/g)].map((match) => match[1] ?? ""));
	}
}

const images: Record<string, string> = {};
const imageRoot = path.join(sample, "docs", "design", "img");

for (const screen of screens) {
	const dir = path.join(imageRoot, screen.id);
	if (!existsSync(dir)) continue;
	for (const file of await readdir(dir)) {
		const name = file.replace(/\.png$/, "");
		facts.files.add(`${screen.id}/${name}`);
		if (screen.converted !== false) images[`${screen.id}/${name}`] = await dataUri(path.join(dir, file), "image/png");
	}
}

const problems = checkData(data, facts);

if (problems.length > 0) {
	console.error(`참조 검사 실패 ${problems.length}건`);
	for (const problem of problems) console.error(`  ${problem}`);
	process.exit(1);
}

const css = await readFile(path.join(here, "style.css"), "utf8");
const js = await readFile(path.join(here, "view.js"), "utf8");
const page = renderPage(data, {css, js, images, frames});

await mkdir(path.dirname(outFile), {recursive: true});
await writeFile(outFile, page);
console.log(`blueprint-view: ${path.relative(root, outFile)} ${(Buffer.byteLength(page) / BytesPerKb).toFixed(0)}KB, 참조 검사 통과`);
