import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import type {AtRule, Node, Root, Rule} from "postcss";

import {findPackage, listPackageBases} from "../../check-kit/parser.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스타일시트 검사의 상수
//
// own_class  직접 작성한 클래스의 `블록__요소--수정자` 형식입니다. 하이픈으로 낱말을 잇는 라이브러리의 클래스는 맞지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const own_class = /^([a-z][a-zA-Z0-9]*)__([a-z][a-zA-Z0-9]*)(?:--([a-z][a-zA-Z0-9]*))?$/;
export const missing_postcss = "postcss가 없습니다. 검사할 프로젝트에 stylelint나 postcss를 개발 의존성으로 설치합니다.";

const quoted_text = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g;
const attribute_selector = /\[[^\]]*\]/g;
const class_selector = /\.((?:\\.|[\p{L}\p{N}_-])+)/gu;

// -----------------------------------------------------------------------------------------------------------------------------------------
// postcss를 찾는 위치
//
// @desc     패키지를 찾는 위치마다 그 위치의 stylelint도 추가하여 반환합니다.
// @caution  pnpm은 stylelint의 의존 패키지인 postcss를 프로젝트의 `node_modules`에 두지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listPostcssBases = (): string[] =>
	listPackageBases().flatMap((base) => {
		try {
			return [base, pathToFileURL(createRequire(base).resolve("stylelint")).href];
		} catch {
			return [base];
		}
	});

const postcss = await findPackage<{default: typeof import("postcss")}>("postcss", listPostcssBases());
const parsed_styles = new WeakMap<CheckedFile, Root>();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스타일시트의 구문 분석
//
// @desc        전달된 글의 구문 트리를 반환합니다.
// @constraint  postcss가 없는 경우, 설치할 패키지를 적은 오류가 발생합니다.
// @caution     source map을 읽으면 검사하지 않는 파일까지 읽으므로, `map`을 끕니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseSource = (source: string): Root => {
	if (postcss === undefined) throw new Error(missing_postcss);

	return postcss.default.parse(source, {map: false});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사할 스타일시트의 구문 트리
//
// @desc  CSS 파일의 구문 트리를 한 번만 만들어 반환하며, 다른 파일에서는 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const parseStyle = (file: CheckedFile): Root | undefined => {
	if (!file.path.endsWith(".css")) return undefined;

	const root = parsed_styles.get(file) ?? parseSource(file.source);

	parsed_styles.set(file, root);

	return root;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 노드의 시작 위치
//
// @desc  파일의 첫 글자부터 센 위치를 반환하며, 위치가 없는 노드는 0을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const startOf = (node: Node): number => node.source?.start?.offset ?? 0;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 조상 노드의 목록
//
// @desc  가까운 조상부터 루트의 바로 아래까지 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listAncestors = (node: Node): Node[] => {
	const parent: Node | undefined = node.parent;
	if (parent === undefined || parent.type === "root") return [];

	return [parent, ...listAncestors(parent)];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 스타일 규칙의 목록
//
// @desc  `@keyframes`의 단계를 제외한 모든 스타일 규칙을 파일의 차례로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listRules = (root: Root): Rule[] => {
	const rules: Rule[] = [];

	root.walkRules((rule) => {
		if (!listAncestors(rule).some((node) => node.type === "atrule" && (node as AtRule).name.endsWith("keyframes"))) rules.push(rule);
	});

	return rules;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선택자 목록의 분리
//
// @desc  괄호와 문자열 안의 쉼표를 제외하고, 쉼표로 나눈 선택자를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const splitSelectors = (selector: string): string[] => postcss?.default.list.comma(selector) ?? [selector];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 선택자의 클래스 이름
//
// @desc     속성 선택자의 값을 제외하고, 점 없는 클래스 이름을 적힌 차례로 반환합니다.
// @example  (".card__root .Mui-selected") → ["card__root", "Mui-selected"]
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listClassNames = (selector: string): string[] => {
	const bare = selector.replace(quoted_text, '""').replace(attribute_selector, "[]");

	return [...bare.matchAll(class_selector)].map((found) => found[1] ?? "");
};
