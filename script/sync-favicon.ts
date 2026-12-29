import {copyFile} from "node:fs/promises";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파비콘의 교체
//
// @desc        저장소의 파비콘을 설치된 for-humanity 패키지의 파비콘 위치에 복사합니다.
// @constraint  for-humanity 0.17에는 파비콘 설정이 없으므로, 패키지의 파일을 직접 교체합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
await copyFile(
	new URL("../content/asset/favicon.svg", import.meta.url),
	new URL(import.meta.resolve("for-humanity/src/asset/favicon.svg")),
);
