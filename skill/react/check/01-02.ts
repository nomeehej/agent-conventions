import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listComponents} from "./component.ts";
import type {Component} from "./component.ts";
import {isTestFile} from "./source.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 파일 이름의 기준
//
// framework_name    라우터나 프레임워크가 정한 파일 이름입니다. `component` 폴더 밖에서는 컴포넌트 이름과 비교하지 않습니다.
// component_folder  프레임워크가 파일 이름을 정하지 않는 컴포넌트의 폴더입니다.
// layer_name        소유자 이름으로 쓸 수 없는 레이어의 폴더 이름입니다.
// role_word         컴포넌트의 역할만 나타내는 낱말입니다. 진입 파일이 아닌 컴포넌트를 이 낱말 하나로 짓지 않습니다.
// layer_folder      진입 파일과 그 밖의 컴포넌트를 구분하는 레이어의 폴더입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const framework_name =
	/^(?:index|main|page|layout|route|loading|error|template|default|not-found|root|opengraph-image|twitter-image|icon|apple-icon)$|^[_$[]/;
const component_folder = /(?:^|\/)component\//;
const layer_name = /^(?:component|page|ui|widget)$/;
const role_word =
	/^(?:actions|badge|body|button|card|cell|col|column|content|detail|dialog|field|footer|header|icon|info|input|item|label|launcher|list|menu|message|modal|panel|popover|row|section|sidebar|skeleton|summary|tab|table|tabs|title|toolbar|view)$/;
const layer_folder = /(?:^|\/)(?:component|page)\//;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 이름의 비교 형태
//
// @desc     대소문자와 `-`를 없앤 글자를 반환합니다.
// @example  ("product-table-section") → "producttablesection"
// -----------------------------------------------------------------------------------------------------------------------------------------
const toPlain = (name: string): string => name.replaceAll("-", "").toLowerCase();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트의 kebab-case 이름
//
// @desc     PascalCase 이름을 소문자와 `-`의 이름으로 바꿉니다.
// @example  ("ProductTable") → "product-table"
// -----------------------------------------------------------------------------------------------------------------------------------------
const toKebab = (name: string): string =>
	name
		.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
		.toLowerCase();

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 하나의 파일 이름 판정
//
// @desc  파일 이름이 이름의 기준과 다른 경우, 문구를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const readFault = (component: Component, path: string): string | undefined => {
	const parts = path.split("/");
	const file = (parts.at(-1) ?? "").replace(/\.tsx$/, "");
	const folder = (parts.at(-2) ?? "").replace(/[()]/g, "");
	const {name, wrapper} = component;
	const isPrefixed = /^(?:ui|wg)-/.test(file) || /^(?:Ui|Wg)(?=[A-Z])/.test(name);
	if (isPrefixed && component_folder.test(path)) {
		const plain = name.replace(/^(?:Ui|Wg)(?=[A-Z])/, "");

		return `레이어 접두사를 빼고 짓습니다. 예: ${toKebab(plain)}.tsx의 ${plain}`;
	}

	const isLoose = /[A-Z]{2}|\d/.test(name) && file === file.toLowerCase() && toPlain(file) === toPlain(name);
	if (file !== toKebab(name) && !isLoose) {
		return `\`${name}\`의 파일은 ${toKebab(name)}.tsx입니다. 파일 이름과 컴포넌트 이름 가운데 틀린 쪽을 고칩니다`;
	}
	if (wrapper === "create" && !file.endsWith("-modal")) {
		return "모달은 이름을 Modal, 파일을 -modal로 끝냅니다. 예: history-modal.tsx의 HistoryModal";
	}
	if (!layer_folder.test(path)) return undefined;

	const screen = /(?:^|\/)page\//.test(path) ? `${folder}-page` : folder;
	const isEntry = [folder, screen, `${folder}-frame`].includes(file);
	if (!isEntry && role_word.test(file)) {
		const owner = layer_name.test(folder) ? "product" : folder;

		return `\`${file}.tsx\`: 역할 낱말 하나 대신 무엇의 것인지 붙입니다. 예: ${owner}-${file}.tsx`;
	}

	const isScreenName = file.endsWith("-page") && !isEntry && /(?:^|\/)component\//.test(path);

	return isScreenName ? `\`-page\`는 화면 진입 파일에만 붙입니다. 예: ${file.replace(/-page$/, "-section")}.tsx` : undefined;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 컴포넌트 파일 이름의 검사
//
// @desc        컴포넌트 하나를 내보내는 `.tsx`에서 이름의 기준과 다른 위치를 반환합니다.
// @constraint  테스트, story, 프레임워크가 이름을 정한 파일은 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const stem = (file.path.split("/").at(-1) ?? "").replace(/\.tsx$/, "");
	const isFramework = stem.includes(".") || (framework_name.test(stem) && !component_folder.test(file.path));
	if (!file.path.endsWith(".tsx") || isTestFile(file.path) || isFramework) return [];

	const exported = listComponents(file.program).filter((component) => component.isExported);

	return exported.length === 1
		? exported.flatMap((component): Fault[] => {
				const message = readFault(component, file.path);

				return message === undefined ? [] : [{start: component.statement.start, message}];
			})
		: [];
};
