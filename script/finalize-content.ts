import {createHash} from "node:crypto";
import {readdir, readFile, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const faviconVersion = createHash("sha256")
	.update(await readFile(new URL("../content/asset/favicon.svg", import.meta.url)))
	.digest("hex");

// for-humanity가 모든 페이지에 같은 lang을 쓰므로 영어인 홈만 en으로 바꿉니다.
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
