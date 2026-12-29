import {createHash} from "node:crypto";
import {readdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 배포할 HTML의 보정 기준
//
// faviconVersion  파비콘의 주소에 추가하는 해시입니다. 파비콘이 바뀐 경우, 주소도 바뀌어 캐시된 파일이 표시되지 않습니다.
// homePath        홈의 파일입니다. 모든 페이지의 lang이 같으므로, 영어로 작성된 홈만 `en`으로 바꿉니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const faviconVersion = createHash("sha256")
	.update(await readFile(new URL("../content/asset/favicon.svg", import.meta.url)))
	.digest("hex");
const homePath = fileURLToPath(new URL("../content/dist/index.html", import.meta.url));

for (const entry of await readdir(new URL("../content/dist/", import.meta.url), {recursive: true, withFileTypes: true})) {
	if (!entry.isFile() || !entry.name.endsWith(".html")) continue;

	const targetPath = path.join(entry.parentPath, entry.name);
	const source = await readFile(targetPath, "utf8");

	await writeFile(
		targetPath,
		(targetPath === homePath ? source.replace(/(<html\b[^>]*\blang=")[^"]*(")/, "$1en$2") : source).replace(
			/(<link\b[^>]*\bhref="[^"]*\/favicon\.svg)(?:\?[^"]*)?"/g,
			`$1?v=${faviconVersion}"`,
		),
	);
}
