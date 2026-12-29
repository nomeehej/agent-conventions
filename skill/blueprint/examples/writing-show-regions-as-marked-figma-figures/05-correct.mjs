// -----------------------------------------------------------------------------------------------------------------------------------------
// Figma 영역 그림의 생성
//
// @desc        Figma의 프레임에서 지정한 node에 번호와 테두리를 표시하며, 해당 영역의 그림을 파일로 저장합니다.
// @constraint  프로젝트의 루트에서 node script/blueprint/figma-capture.mjs <저장 경로> <프레임 node> <영역 node>로 실행합니다.
// @constraint  영역 node는 번호의 순서대로 여러 개를 전달하며, +로 시작하는 node는 번호 없이 그림의 범위에만 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
import {readFileSync, writeFileSync} from "node:fs";
import {chromium} from "playwright";

const fileKey = "Ab12Cd34Ef56Gh78Ij90Kl";
const padding = 40;
const margin = 60;
const [outPath, frameId, ...nodeArgs] = process.argv.slice(2);
const nodeIds = nodeArgs.map((arg) => arg.replace(/^\+/, ""));
const markIds = nodeArgs.filter((arg) => !arg.startsWith("+"));
const headers = {"X-Figma-Token": readFileSync(".ignore/figma-token", "utf8").trim()};

const getJson = async (url) => {
	const response = await fetch(url, {headers});

	if (!response.ok) {
		console.error(`Figma ${response.status}: ${url}`);
		process.exit(1);
	}

	return response.json();
};

const nodes = await getJson(`https://api.figma.com/v1/files/${fileKey}/nodes?ids=${[frameId, ...nodeIds].map(encodeURIComponent).join(",")}&depth=1`);
const frame = nodes.nodes[frameId].document.absoluteBoundingBox;

const boxOf = (id) => {
	const box = nodes.nodes[id].document.absoluteBoundingBox;

	return {x: box.x - frame.x + margin, y: box.y - frame.y + margin, width: box.width, height: box.height};
};

const boxes = nodeIds.map(boxOf);
const left = Math.min(...boxes.map((box) => box.x)) - padding;
const top = Math.min(...boxes.map((box) => box.y)) - padding;
const width = Math.max(...boxes.map((box) => box.x + box.width)) + padding - left;
const height = Math.max(...boxes.map((box) => box.y + box.height)) + padding - top;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 영역의 표시
//
// marks  node의 테두리가 가려지지 않도록, 상하좌우로 6px씩 크게 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const marks = markIds
	.map(boxOf)
	.map((box, index) => `<i style="left:${box.x - 6}px;top:${box.y - 6}px;width:${box.width + 12}px;height:${box.height + 12}px"><b>${index + 1}</b></i>`)
	.join("");
const images = await getJson(`https://api.figma.com/v1/images/${fileKey}?ids=${encodeURIComponent(frameId)}&scale=1&format=png&use_absolute_bounds=true`);
const png = Buffer.from(await (await fetch(images.images[frameId])).arrayBuffer());
const browser = await chromium.launch();
const page = await browser.newPage({viewport: {width: Math.ceil(frame.width) + margin * 2, height: Math.ceil(frame.height) + margin * 2}});

await page.setContent(
	`<style>body{margin:0;background:#fff}div{padding:${margin}px}img{display:block}i{position:absolute;box-sizing:border-box;border:2px solid #e5484d;border-radius:4px}b{position:absolute;left:-2px;top:-24px;padding:0 6px;background:#e5484d;color:#fff;font:600 14px/22px sans-serif}</style><div><img src="data:image/png;base64,${png.toString("base64")}"></div>${marks}`,
);
await page.locator("img").evaluate((image) => image.decode());
writeFileSync(outPath, await page.screenshot({clip: {x: left, y: top, width, height}}));
await browser.close();

console.info(`${outPath} 저장. Figma ${nodes.lastModified.slice(0, 10)} 판, 표시 ${markIds.length}개`);
