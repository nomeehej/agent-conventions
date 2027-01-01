import type {Node, Program} from "oxc-parser";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listComponents, readTypeName} from "./component.ts";
import type {Component} from "./component.ts";
import {listNodes} from "./node.ts";
import {listImports} from "./source.ts";
import type {ImportedName} from "./source.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라이브러리 래퍼의 기준
//
// ui_library     화면에 컴포넌트를 제공하는 라이브러리입니다. 아이콘 패키지는 포함하지 않습니다.
// screen_path    화면과 widget의 경로입니다. 이 경로에서는 라이브러리 컴포넌트를 직접 쓰지 않습니다.
// app_setup      앱 전체를 설정하는 컴포넌트입니다. 래퍼를 거치지 않습니다.
// style_prop     라이브러리의 스타일 주입 프롭과 렌더 태그를 바꾸는 프롭입니다.
// passing_type   감싼 타입의 프롭을 그대로 여는 타입입니다.
// library_alias  가져오기 없이 라이브러리 타입을 나타내는 이름입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const ui_library =
	/^(?:@mui\/(?:material|joy|lab|x-[\w-]+)|antd|@chakra-ui\/(?!icons)|@radix-ui\/react-(?!icons)|radix-ui$|@headlessui\/react|@base-ui(?:-components)?\/react|react-aria-components|@mantine\/|@heroui\/|@ark-ui\/react)/;
const screen_path = /(?:^|\/)(?:page|component\/widget)\//;
const app_setup = /Provider$|^(?:CssBaseline|GlobalStyles)$/;
const style_prop = /^(?:sx|classes|slotProps|slots|componentsProps|components|classNames|styles|asChild|component)$/;
const passing_type = /^(?:Omit|Partial|PropsWithChildren|Readonly|Required)$/;
const library_alias = /^Mui\w*Props$/;

type TypeNode = Extract<Node, {type: "TSTypeReference" | "TSInterfaceHeritage"}>;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 원본 프롭스 전체를 여는 타입의 판정
//
// @desc        라이브러리의 프롭스 타입, 그 타입의 `Omit`, 교차 타입, 라이브러리 컴포넌트의 `ComponentProps`인지 확인합니다.
// @constraint  프롭을 하나씩 여는 `Pick`과 인덱스 접근은 해당하지 않습니다.
// @constraint  라우터의 오류 화면처럼 프레임워크가 정한 계약은 래퍼가 아니므로, UI 라이브러리의 타입만 해당합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildLibraryTest = (imports: ImportedName[]): ((type: Node) => boolean) => {
	const isLibraryName = (name: string): boolean => {
		const found = imports.find((item) => item.local === name);

		return found === undefined ? library_alias.test(name) : ui_library.test(found.source);
	};
	const isWhole = (type: Node): boolean => {
		if (type.type === "TSIntersectionType") return type.types.some((item) => isWhole(item as Node));
		if (type.type !== "TSTypeReference" && type.type !== "TSInterfaceHeritage") return false;

		const {typeName, expression, typeArguments} = type as TypeNode & {typeName?: Node; expression?: Node};
		const head = (typeName ?? expression) as Node;
		const name = head.type === "Identifier" ? head.name : "";
		const [first] = typeArguments?.params ?? [];

		if (passing_type.test(name)) return first !== undefined && isWhole(first as Node);
		if (name.startsWith("ComponentProps")) {
			return first?.type === "TSTypeQuery" && listNodes(first).some((node) => node.type === "Identifier" && isLibraryName(node.name));
		}

		return name.endsWith("Props") && isLibraryName(name);
	};

	return isWhole;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 화면에서 직접 쓴 라이브러리 컴포넌트의 조회
//
// @desc  화면과 widget에서 라이브러리 컴포넌트를 JSX에 처음 쓴 위치를 이름마다 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findDirectUses = (program: Program | undefined, imports: ImportedName[]): Fault[] => {
	const names = new Set(
		imports
			.filter((item) => !item.isType && ui_library.test(item.source) && /^[A-Z]/.test(item.local) && !app_setup.test(item.imported))
			.map((item) => item.local),
	);
	const uses = listNodes(program).flatMap((node) => {
		if (node.type !== "JSXOpeningElement") return [];

		const head = node.name.type === "JSXMemberExpression" ? node.name.object : node.name;

		return head.type === "JSXIdentifier" && names.has(head.name) ? [{name: head.name, start: node.start}] : [];
	});

	return uses
		.filter((use, index) => uses.findIndex((item) => item.name === use.name) === index)
		.map((use) => ({
			start: use.start,
			message: `\`${use.name}\`: 라이브러리 컴포넌트는 component/ui 래퍼를 거칩니다. 예: import {Button} from "@/component/ui/button/button"`,
		}));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 공개하는 타입 선언의 이름
//
// @desc  내보냈거나 컴포넌트의 프롭스로 받는 타입의 이름을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listOpened = (program: Program | undefined, components: Component[]): Set<string> => {
	const exported = (program?.body ?? []).flatMap((statement) => {
		if (statement.type !== "ExportNamedDeclaration") return [];

		const declared = statement.declaration as {id?: {name?: string} | null} | null;
		const listed = statement.specifiers.flatMap((specifier) => (specifier.local.type === "Identifier" ? [specifier.local.name] : []));

		return [...listed, declared?.id?.name ?? ""];
	});

	return new Set([...exported, ...components.map((component) => readTypeName(component.propsType))]);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 라이브러리 래퍼 계약의 검사
//
// @desc  화면에서 직접 쓴 라이브러리 컴포넌트, 원본 프롭스 전체를 연 선언, 스타일 주입 프롭을 연 선언을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const imports = listImports(file.program);
	const isWhole = buildLibraryTest(imports);
	const nodes = listNodes(file.program);
	const whole = '원본 프롭스 전체 대신 필요한 프롭만 하나씩 엽니다. 예: color?: MuiButtonProps["color"]';
	const injected = '스타일 주입 프롭은 열지 않습니다. 표시 프롭만 하나씩 엽니다. 예: color?: MuiButtonProps["color"]';

	const components = listComponents(file.program);
	const opened = listOpened(file.program, components);
	const declared = nodes.flatMap((node): Fault[] => {
		const isAlias = node.type === "TSTypeAliasDeclaration" && node.id.name.endsWith("Props") && isWhole(node.typeAnnotation as Node);
		const isExtended = node.type === "TSInterfaceDeclaration" && node.extends.some((item) => isWhole(item as Node));
		if (!isAlias && !isExtended) return [];

		return opened.has((node as {id: {name: string}}).id.name) ? [{start: node.start, message: whole}] : [];
	});
	const annotated = components.flatMap((component): Fault[] => {
		const {propsType, isExported} = component;

		return isExported && propsType !== undefined && isWhole(propsType) ? [{start: propsType.start, message: whole}] : [];
	});
	const indexed = nodes
		.filter((node) => node.type === "TSInterfaceDeclaration" || node.type === "TSTypeAliasDeclaration")
		.flatMap((node) => listNodes(node))
		.flatMap((node): Fault[] => {
			if (node.type !== "TSIndexedAccessType") return [];

			const key =
				node.indexType.type === "TSLiteralType" && node.indexType.literal.type === "Literal" ? String(node.indexType.literal.value) : "";

			return style_prop.test(key) && isWhole(node.objectType as Node) ? [{start: node.start, message: injected}] : [];
		});
	const styled = nodes.flatMap((node): Fault[] => {
		if (node.type !== "TSPropertySignature" || node.key.type !== "Identifier" || !style_prop.test(node.key.name)) return [];

		const isFromLibrary = listNodes(node.typeAnnotation).some(
			(item) => item.type === "Identifier" && imports.some((name) => name.local === item.name && ui_library.test(name.source)),
		);

		return isFromLibrary ? [{start: node.start, message: injected}] : [];
	});

	return [...(screen_path.test(file.path) ? findDirectUses(file.program, imports) : []), ...declared, ...annotated, ...indexed, ...styled];
};
