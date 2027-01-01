import type {Program} from "oxc-parser";

import {isTestPath} from "../../check-kit/match.ts";
import type {CheckedFile} from "../../check-kit/parser.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 종류를 판정하는 상수
//
// react_source  React 코드에서 가져오는 패키지입니다. `react`, `react-dom`, `@tanstack/react-query`, `zustand`가 여기에 해당합니다.
// support_path  story와 테스트 지원 파일의 경로입니다. 테스트 파일의 판정은 check-kit의 것을 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const react_source = /(?:^|\/)react(?:$|[-/])|^zustand(?:$|\/)/;
const support_path = /\.stories\.[a-z]+$|(?:^|\/)_fixture\//;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 가져온 이름 하나
//
// local     파일 안에서 쓰는 이름입니다.
// imported  패키지가 내보낸 이름입니다. 기본 가져오기와 네임스페이스는 파일 안의 이름과 같습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface ImportedName {
	local: string;
	imported: string;
	source: string;
	isType: boolean;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 가져온 이름의 목록
//
// @desc  파일의 import 문에서 가져온 이름을 모두 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const listImports = (program: Program | undefined): ImportedName[] =>
	(program?.body ?? []).flatMap((statement) => {
		if (statement.type !== "ImportDeclaration") return [];

		return (statement.specifiers ?? []).map((specifier) => ({
			local: specifier.local.name,
			imported:
				specifier.type === "ImportSpecifier" && specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.local.name,
			source: statement.source.value,
			isType: statement.importKind === "type" || (specifier.type === "ImportSpecifier" && specifier.importKind === "type"),
		}));
	});

// -----------------------------------------------------------------------------------------------------------------------------------------
// React 코드의 판정
//
// @desc  `.tsx` 파일이거나 React의 패키지를 가져오는 파일인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isReactFile = (file: CheckedFile): boolean =>
	file.path.endsWith(".tsx") || listImports(file.program).some((name) => react_source.test(name.source));

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트 파일의 판정
//
// @desc  테스트, story, 모의 구현의 파일인지 확인합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isTestFile = (path: string): boolean => isTestPath(path) || support_path.test(path);
