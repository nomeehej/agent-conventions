---
layer: full
readWhen: 구역 그림을 만들거나 다시 뜰 때
---

# 영역 표시 그림으로 구역 설명

구역 중분류마다 Figma 영역 표시 그림 하나를 넣고 표시 번호를 `구성 요소` 표의 `번호`와 맞춥니다.
화면 모양을 글자로 그리지 않고 구역 그림에 앱 캡처를 쓰지 않습니다.

구역 중분류마다 그 구역의 Figma 그림 하나를 넣고 구성 요소 표의 `번호`를 그림의 표시 번호와 맞춥니다.
그림의 기준은 Figma입니다. 설계서는 구현 전에 쓰기 때문입니다.
화면 모양을 글자로 그리지 않습니다. 손으로 그린 모양은 Figma가 바뀔 때마다 손으로 고쳐야 하기 때문입니다.

| 항목 | 쓰는 법 |
| --- | --- |
| 그림 줄 | Markdown 그림 한 줄. `![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)`. 이름 줄 없음 |
| 대체 글 | 그림이 보여 주는 구역과 자료의 날짜 |
| 경로 | 설계서 파일을 기준으로 한 상대 경로 |
| 자리 | 구역 중분류의 설명 문단 뒤, `<구역> 구성 요소` 표 앞 |
| 표시 | Figma node 경계에서 계산. 상자를 손으로 그리지 않음 |
| 만드는 법 | `figma-capture.mjs <저장 경로> <프레임> <1번 node> ...`. `+` 붙은 node는 표시 없이 자르는 범위에만 |
| 파일 | `docs/design/img/<화면>/figma-<구역>.png`. 질의 그림은 `img/<화면>/question-<질의 id>.png` |
| 다시 뜨기 | 명령 전부를 `Sources`의 `그림 재생성 명령`에 `bash` 코드 블록으로 한 줄씩 |
| 그림 속 값 | 예시 값. 모양의 기준은 Figma |

## 유의 사항

- 앱 화면 캡처를 구역 그림으로 쓰지 않습니다.
- 토큰은 git 밖 파일에서 읽고 출력에 찍지 않습니다.
- node 경계가 보이는 영역보다 크면 숨은 레이어 때문입니다. 그림을 보고 안쪽 node로 바꿉니다.
- Figma에 없는 상태(대기, 빈 값, 실패)는 그 상태를 그린 Figma 프레임이 있을 때만 그림을 둡니다. 없으면 표로만 씁니다.

## 관련 규칙

- 2.4: BE에게 묻는 질의의 질문 줄 아래에 두는 그림
- 4.6: 화면 모양이 아닌 흐름과 트리

**Incorrect 1 (화면 모양을 글자로 그려 Figma가 바뀔 때마다 손으로 고쳐야 하고 구성 요소 표와 번호가 이어지지 않습니다):**

````markdown
**조건 줄 화면**

```text
+------------------------------------------------------------------------+
| [ 상태: 전체 v ]  [ 코드 또는 이름        ]  (조회) (초기화)  [쿠폰 등록] |
+------------------------------------------------------------------------+
```
````

**Correct 1 (영역 표시 그림을 넣고 같은 번호의 구성 요소 표를 붙입니다):**

```markdown
![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)

**조건 줄 구성 요소**

| 번호 | 구성 요소 | 규칙 | Figma |
| --- | --- | --- | --- |
| 1 | 상태 선택 | 전체, 초안, 진행 중, 일시 중지, 만료 | 20:112 |
| 2 | 검색어 | 쿠폰 코드나 이름의 일부 | 20:114 |
| 3 | 조회 | 주소에 반영 → 목록 조회, 1페이지 | 20:116 |
| 4 | 쿠폰 등록 | 누르면 등록 화면으로 이동 | 20:118 |
```

**Incorrect 2 (그림을 넣지 않고 경로만 글자로 적고 다시 뜨는 명령을 구역 절에 둡니다):**

````markdown
### Filter bar

조건 줄의 그림은 `img/coupon-list/figma-filter.png`에 있습니다.

**그림 재생성 명령**

```bash
node script/blueprint/figma-capture.mjs img/coupon-list/figma-filter.png 20:100 20:112 20:114 20:116 20:118
```
````

**Correct 2 (구역 절에는 그림 한 줄만 두고 명령은 `Sources`에 모읍니다):**

`Filter bar`

```markdown
![Figma 12-08의 조건 줄](img/coupon-list/figma-filter.png)
```

`Sources`

````markdown
**그림 재생성 명령**

```bash
node script/blueprint/figma-capture.mjs img/coupon-list/figma-filter.png 20:100 20:112 20:114 20:116 20:118 +20:101
node script/blueprint/figma-capture.mjs img/coupon-list/figma-table.png 20:100 20:131 20:151 20:152 20:153 20:170
```
````

**Correct (Figma 프레임을 받아 node 경계로 표시를 계산해 그림에 그려 넣습니다. 프로젝트의 `script/blueprint/`에 복사합니다):**

```js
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
const outline = 6;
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
	.map((box, index) => `<i style="left:${box.x - outline}px;top:${box.y - outline}px;width:${box.width + outline * 2}px;height:${box.height + outline * 2}px"><b>${index + 1}</b></i>`)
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
```
