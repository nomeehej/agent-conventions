import {copyFile} from "node:fs/promises";

// 제약: for-humanity 0.17에는 파비콘 설정이 없어 설치된 패키지의 파일을 바꿉니다.
await copyFile(
	new URL("../content/asset/favicon.svg", import.meta.url),
	new URL(import.meta.resolve("for-humanity/src/asset/favicon.svg")),
);
