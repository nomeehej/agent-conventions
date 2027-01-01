import {existsSync, readFileSync} from "node:fs";
import {dirname, join, relative} from "node:path";
import type {Root, Rule} from "postcss";

import {listFiles} from "../../check-kit/files.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {listAncestors, parseSource, parseStyle, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 토큰 대체값 검사의 상수
//
// token_prefix    5.5가 정한 우리 토큰의 접두사입니다. 목록에서 찾지 못해도 공통 토큰으로 처리합니다.
// token_selector  공통 토큰을 선언하는 선택자입니다. 테마를 바꾸는 선택자도 포함합니다.
// var_use         `var()`의 이름과, 대체값이 있는 경우의 쉼표입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const token_prefix = "--app-";
const token_selector = /(?:^|,)\s*(?::root|html|body|\[data-theme|\.(?:light|dark)(?![\w-]))/;
const var_use = /var\(\s*(--[^\s,)]+)\s*(,?)/g;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 토큰의 목록
//
// common      `:root`와 테마에 선언한 변수의 이름입니다.
// registered  `@property`로 등록한 변수의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Tokens {
	common: string[];
	registered: string[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스타일시트 하나의 토큰
//
// @desc  `:root`와 `@theme`에 선언한 변수와 `@property`로 등록한 변수를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listTokens = (root: Root): Tokens => {
	const tokens: Tokens = {common: [], registered: []};

	root.walkDecls(/^--/, (decl) => {
		const isCommon = listAncestors(decl).some(
			(node) =>
				(node.type === "rule" && token_selector.test((node as Rule).selector)) ||
				(node.type === "atrule" && "name" in node && node.name === "theme"),
		);

		if (isCommon) tokens.common.push(decl.prop);
	});
	root.walkAtRules("property", (atRule) => {
		tokens.registered.push(atRule.params.trim());
	});

	return tokens;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 저장소의 루트
//
// @desc  전달된 폴더부터 위로 `.git`이 있는 폴더를 찾아 반환하며, 없는 경우 작업 폴더를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRepositoryRoot = (folder: string): string => {
	if (existsSync(join(folder, ".git"))) return folder;

	return dirname(folder) === folder ? process.cwd() : findRepositoryRoot(dirname(folder));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 프로젝트의 토큰 조회
//
// @desc     저장소의 모든 스타일시트에서 토큰을 읽어 반환합니다.
// @caution  패키지 폴더에서 실행해도 다른 폴더의 토큰 파일을 읽도록, 작업 폴더가 아니라 저장소의 루트에서 찾습니다.
// @caution  구문 오류가 있는 파일은 토큰을 읽지 않으며, 그 파일을 검사하는 경우에 오류가 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readProjectTokens = (): Tokens => {
	const root = relative(process.cwd(), findRepositoryRoot(process.cwd()));
	const found = listFiles(root || ".", /\.css$/).map((path) => {
		const source = readFileSync(path, "utf8");

		try {
			return listTokens(parseSource(source));
		} catch (error) {
			if (!(error instanceof Error && error.name === "CssSyntaxError")) throw error;

			return {common: [], registered: []};
		}
	});

	return {common: found.flatMap((tokens) => tokens.common), registered: found.flatMap((tokens) => tokens.registered)};
};

const project_tokens: {read?: Tokens} = {};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `var()` 대체값 검사
//
// @desc        공통 토큰에 붙인 대체값과, 목록에 없는 변수에 빠진 대체값을 반환합니다.
// @constraint  목록은 저장소와 검사하는 파일의 `:root`, 테마 선언이며, `--app-`으로 시작하는 변수도 공통 토큰입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const root = parseStyle(file);
	if (root === undefined) return [];

	project_tokens.read ??= readProjectTokens();

	const own = listTokens(root);
	const common = new Set([...project_tokens.read.common, ...own.common]);
	const registered = new Set([...project_tokens.read.registered, ...own.registered]);
	const faults: {start: number; message: string}[] = [];

	root.walkDecls((decl) => {
		for (const [, name = "", comma] of decl.value.matchAll(var_use)) {
			const isCommon = name.startsWith(token_prefix) || common.has(name);
			if (registered.has(name) || isCommon !== (comma === ",")) continue;

			faults.push({
				start: startOf(decl),
				message: isCommon
					? `공통 토큰은 대체값 없이 \`var(${name})\`으로 씁니다`
					: `\`${name}\`은 공통 토큰이 아닙니다. \`var(${name}, 10px)\`처럼 대체값을 붙입니다. 여러 파일이 쓰면 토큰에 한 번만 적습니다`,
			});
		}
	});

	return faults;
};
