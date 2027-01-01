import type {Node, VariableDeclarator} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {isTestFile} from "./syntax.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 2.2 검사의 상수
//
// owner_offset     `_constant` 파일의 경로에서 소유자 폴더의 끝에서부터의 위치입니다.
// banned_folder    소유자 아래에 만들지 않는 폴더입니다.
// constant_folder  상수를 내보내는 폴더와 환경 값의 폴더입니다.
// tool_config      내보내기 형식을 도구가 정하는 설정 파일입니다.
// root_config      루트의 환경 값 파일입니다. 소유자 아래의 config 폴더가 아닙니다.
// url_folder       아래 폴더의 이름을 URL이 정하는 라우트 폴더입니다.
// framework_name   프레임워크가 정한 내보내기의 이름입니다.
// data_name        snake_case나 대문자로 적은 데이터 상수의 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const owner_offset = -3;
const banned_folder = /^(?:config|constants|common)$/;
const constant_folder = /^(?:_?constants?|_?config)$/;
const tool_config = /\.config\.[cm]?[jt]s$/;
const root_config = /(?:^|\/)config\/(?:env|feature)\.ts$/;
const url_folder = /^(?:app|route|routes|pages)$/;
const framework_name = /^unstable_settings$/;
const data_name = /^(?:[a-z][a-z0-9]*(?:_[a-z0-9]+)+|[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)$/;

const folder_message = "소유자 아래에 config, constants, common 폴더를 만들지 않고 상수를 _constant/<주제>.ts에 둡니다";
const prefix_message = "_constant 파일의 상수 이름은 파일의 주제로 시작합니다. 예: _constant/legend.ts의 legend_hit_tolerance_px";
const owner_message = "상수 이름에 소유자 이름을 반복하지 않습니다. 예: page/product-detail의 legend_hit_tolerance_px";
const export_message =
	"한 파일만 쓰는 상수는 export를 빼고, 둘 이상이 쓰면 소유자의 _constant/<주제>.ts나 루트 constant/<주제>.ts로 옮깁니다";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 데이터 리터럴의 판정
//
// @desc  값이 리터럴, 리터럴의 배열과 객체, 리터럴의 연산, 리터럴로 만든 Set과 Map인 경우 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isData = (node: Node): boolean => {
	if (node.type === "Literal") return true;
	if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") return isData(node.expression);
	if (node.type === "TemplateLiteral") return node.expressions.every(isData);
	if (node.type === "UnaryExpression") return isData(node.argument);
	if (node.type === "BinaryExpression") return isData(node.left) && isData(node.right);
	if (node.type === "ArrayExpression") return node.elements.every((element) => element !== null && isData(element));
	if (node.type === "ObjectExpression") return node.properties.every((property) => property.type === "Property" && isData(property.value));
	if (node.type !== "NewExpression" || node.callee.type !== "Identifier") return false;

	return /^(?:Set|Map)$/.test(node.callee.name) && node.arguments.every(isData);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 내보낸 const의 목록 조회
//
// @desc  파일에서 이름을 붙여 내보낸 const의 선언을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listExportedConsts = (statement: Node): VariableDeclarator[] => {
	if (statement.type !== "ExportNamedDeclaration" || statement.declaration?.type !== "VariableDeclaration") return [];

	return statement.declaration.kind === "const" ? statement.declaration.declarations : [];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// `_constant` 파일의 이름 위반 조회
//
// @desc        데이터 상수의 이름이 파일의 주제로 시작하지 않거나, 두 낱말 이상의 소유자 이름을 반복하는 위반을 반환합니다.
// @constraint  주제가 여러 낱말인 파일은 이름이 그 가운데 한 낱말로 시작하면 주제를 붙인 이름으로 처리합니다.
// @constraint  스키마와 파서 묶음처럼 함수를 담은 값은 이름의 형식이 다르므로 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listNameFaults = (declarators: VariableDeclarator[], segments: string[]): Fault[] => {
	const topic = (segments.at(-1) ?? "").split(".")[0]?.replaceAll("-", "_") ?? "";
	const owner = (segments.at(owner_offset) ?? "").replaceAll("-", "_");
	const words = topic.split("_").flatMap((word) => [word, word.replace(/s$/, "")]);

	return declarators.flatMap((declarator) => {
		if (declarator.id.type !== "Identifier" || !declarator.init) return [];

		const name = declarator.id.name;
		if (!(data_name.test(name) || isData(declarator.init))) return [];

		const isTopical = words.some((word) => name === word || name.startsWith(`${word}_`));
		if (!isTopical) return [{start: declarator.start, message: prefix_message}];

		const isRepeated = owner.includes("_") && owner !== topic && `${name.slice(name.indexOf("_"))}_`.includes(`_${owner}_`);

		return isRepeated ? [{start: declarator.start, message: owner_message}] : [];
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이 검사가 볼 수 없는 예제
//
// unseenExamples  상수를 몇 파일이 쓰는지는 다른 파일을 읽어야 알 수 있는 예제입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const unseenExamples = ["01-incorrect", "03-incorrect"];

// -----------------------------------------------------------------------------------------------------------------------------------------
// 소유자 상수의 검사
//
// @desc  소유자 아래의 금지된 폴더, `_constant` 파일의 이름, 상수 폴더 밖에서 내보낸 상수를 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file: CheckedFile) => {
	const segments = file.path.split("/");
	const folders = segments.slice(segments.lastIndexOf("src") + 1, -1);
	const banned = folders.findIndex((folder) => banned_folder.test(folder));
	const isRoute = folders.slice(0, banned).some((folder) => url_folder.test(folder));
	const isBanned = banned > 0 && !isRoute && !root_config.test(file.path);
	const folderFaults = isBanned ? [{start: 0, message: folder_message}] : [];

	if (isTestFile(file.path) || tool_config.test(file.path)) return folderFaults;

	const declarators = (file.program?.body ?? []).flatMap((statement) => listExportedConsts(statement as Node));

	if (segments.at(-2) === "_constant") return [...folderFaults, ...listNameFaults(declarators, segments)];
	if (segments.slice(0, -1).some((folder) => constant_folder.test(folder))) return folderFaults;

	const exported = declarators.flatMap((declarator) => {
		const name = declarator.id.type === "Identifier" ? declarator.id.name : "";
		const isConstant = data_name.test(name) && !framework_name.test(name);

		return isConstant && declarator.init && isData(declarator.init) ? [{start: declarator.start, message: export_message}] : [];
	});

	return [...folderFaults, ...exported];
};
