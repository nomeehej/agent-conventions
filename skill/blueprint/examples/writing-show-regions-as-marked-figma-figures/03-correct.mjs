// ----------------------------------------------------------------------------------------
// Figma 프레임 그림과 구역 표시를 설계 문서 그림으로 저장
//
//   사용법
//      `node script/blueprint/figma-capture.mjs <저장 경로> <프레임 node> <1번 node> ...
//      [+자르기만 할 node]`로 실행한다.
//
//   토큰
//      `.ignore/figma-token`에서 읽고 출력에 찍지 않는다.
//
//   자르는 범위
//      넘긴 node 전부를 감싼 상자에 여백 40을 더한다.
//
//   `+` 붙은 node
//      구역 표시는 하지 않고 자르는 범위에만 포함한다.
//
//   PNG
//      구역 표시 상자와 번호를 그려 넣어 저장한다.
//      문서는 같은 경로를 `![설명](경로)`로 보여 준다. 그래서 다시 떠도 문서는 그대로다.
// ----------------------------------------------------------------------------------------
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

// ----------------------------------------------------------------------------------------
// 구역 표시 상자
//
// node보다 6 크게 잡아 node 테두리를 가리지 않는다.
// 번호는 상자 왼쪽 위 바깥에 붙인다.
// ----------------------------------------------------------------------------------------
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
