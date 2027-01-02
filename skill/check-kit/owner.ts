import {existsSync, readFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import type {Program} from "oxc-parser";

import {isTestPath} from "./match.ts";
import {findProjectRoot, toPathFrom} from "./project.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일을 소유한 스킬의 판정 기준
//
// comment          스크립트 파일과 스타일시트입니다. 주석의 규칙은 언어를 가리지 않습니다.
// typescript       스크립트 파일입니다.
// react            `.tsx`와, react 스킬이 React 코드로 보는 패키지를 가져오는 스크립트 파일입니다.
// css              스타일시트, react의 파일, `.css`나 `clsx`를 가져오는 스크립트 파일입니다.
// server           서버 전용 패키지를 값으로 가져오는 스크립트 파일과, 서버 패키지의 스크립트 파일입니다.
// testing          테스트 파일과 테스트 폴더의 파일, 러너의 설정 파일, 테스트 도구를 가져오는 파일입니다.
// server_packages  폴더마다 서버 패키지인지 판정한 결과입니다.
//
// @constraint  react의 패키지는 `react/check/source.ts`의 판정과 같이 `react-query`, `zustand`를 포함합니다.
// @constraint  server의 근거에서 type만 가져오는 문장과 `hono/client`, `hono/jsx`, 기기용 drizzle 드라이버는 제외합니다.
// @constraint  서버 패키지는 가장 가까운 `package.json`의 `dependencies`에 서버 패키지가 있는 패키지입니다.
// @constraint  그 `package.json`의 어느 의존성 목록에도 화면 라이브러리가 없어야 합니다.
// @caution     blueprint는 설계서 폴더를 검사하므로 포함하지 않습니다.
// @caution     서버의 배치 규칙을 다른 파일에 적용하지 않도록, 서버 코드가 확실한 파일만 server로 판정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const skill_kinds = ["comment", "typescript", "react", "css", "server", "testing"] as const;
export const checked_file = /(?<!\.d)\.(?:ts|tsx|mts|cts|css)$/;
const react_import = /(?:^|\/)react(?:$|[-/])|^zustand(?:$|\/)/;
const class_import = /\.css(?:\?.*)?$|^clsx(?:\/|$)/;
const server_import =
	/^(?:hono(?!\/(?:client|jsx)(?:\/|$))(?:\/|$)|@hono\/|drizzle-orm(?!\/(?:expo-sqlite|op-sqlite|sql-js)(?:\/|$))(?:\/|$)|express$|fastify(?:\/|$)|@nestjs\/|@prisma\/client|pg$|mysql2(?:\/|$)|better-sqlite3$|postgres$)/;
const screen_package = /^(?:react|react-dom|react-native|vue|svelte|solid-js|preact|@angular\/core)$/;
const test_import = /^(?:vitest(?:\/|$)|@vitest\/|@playwright\/test$|playwright$|msw(?:\/|$)|@testing-library\/)/;
const runner_file = /(?:^|\/)(?:(?:vitest|playwright|jest)[\w.-]*\.(?:config|setup)|setup(?:[.-]?tests?)?|test[.-]?setup)\.[cm]?tsx?$/i;

const server_packages = new Map<string, boolean>();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스킬의 이름
//
// @desc  파일을 검사하는 스킬을 가리키는 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export type SkillKind = (typeof skill_kinds)[number];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 서버 패키지의 판정
//
// @desc     폴더에서 위로 올라가 처음 만나는 `package.json`을 확인하여, 서버 패키지이면 참을 반환합니다.
// @caution  읽을 수 없는 `package.json`은 다른 스킬의 검사를 막지 않도록 서버 패키지가 아닌 것으로 봅니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isServerPackage = (folder: string): boolean => {
	const known = server_packages.get(folder);
	if (known !== undefined) return known;

	const manifest = join(folder, "package.json");
	const readManifest = (): boolean => {
		try {
			const found = JSON.parse(readFileSync(manifest, "utf8").replace(/^\uFEFF/, ""));
			const screens = Object.keys({...found.dependencies, ...found.devDependencies, ...found.peerDependencies});

			return (
				Object.keys(found.dependencies ?? {}).some((name) => server_import.test(name)) && !screens.some((name) => screen_package.test(name))
			);
		} catch {
			return false;
		}
	};
	const isServer = existsSync(manifest) ? readManifest() : dirname(folder) !== folder && isServerPackage(dirname(folder));

	server_packages.set(folder, isServer);

	return isServer;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일을 소유한 스킬의 조회
//
// @desc        확장자, 경로, 가져오는 곳을 확인하여 파일을 검사할 스킬을 반환합니다.
// @constraint  검사하지 않는 확장자이면 빈 목록입니다.
// @constraint  테스트와 러너 설정은 작업 폴더가 아니라 프로젝트 루트를 기준으로 한 경로로 판정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listOwners = (path: string, program: Program | undefined): SkillKind[] => {
	if (!checked_file.test(path)) return [];
	if (path.endsWith(".css")) return ["comment", "css"];

	const imports = (program?.body ?? []).flatMap((statement) => (statement.type === "ImportDeclaration" ? [statement] : []));
	const sources = imports.map((statement) => statement.source.value);
	const values = imports.filter(
		(statement) =>
			statement.importKind !== "type" &&
			!(
				statement.specifiers.length > 0 &&
				statement.specifiers.every((item) => item.type === "ImportSpecifier" && item.importKind === "type")
			),
	);
	const local = toPathFrom({folder: findProjectRoot(path), path});
	const isReact = path.endsWith(".tsx") || sources.some((source) => react_import.test(source));
	const owned: Record<SkillKind, boolean> = {
		comment: true,
		typescript: true,
		react: isReact,
		css: isReact || sources.some((source) => class_import.test(source)),
		server: values.some((statement) => server_import.test(statement.source.value)) || isServerPackage(dirname(resolve(path))),
		testing: isTestPath(local) || runner_file.test(local) || sources.some((source) => test_import.test(source)),
	};

	return skill_kinds.filter((kind) => owned[kind]);
};
