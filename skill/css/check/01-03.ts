import type {Node} from "oxc-parser";

import type {CheckedFile} from "../../check-kit/parser.ts";
import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";
import {listAttributes} from "./class-name.ts";
import {listClassNames, listRules, own_class, parseStyle, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 역할이 아닌 이름의 낱말
//
// structure_words  구조를 나타내는 낱말입니다. camelCase의 낱말 하나와 비교하므로 `checkbox`는 해당하지 않습니다.
// role_word        역할이나 글의 줄바꿈을 나타내는 합성어입니다. 구조 낱말이 아니므로 나누기 전에 지웁니다.
// size_word        치수를 담은 낱말입니다. `h1`이나 `step2`처럼 단계를 나타내는 수는 해당하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const structure_words = new Set(["container", "wrapper", "wrap", "box", "inner", "outer"]);
const role_word = /(?:combo|list|check|text)Box|(?:no|No)Wrap/g;
const size_word = /^(?:gap|margin|padding|width|height|space|spacing|size|radius|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|px|py)\d+$|\d+px$/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 역할이 아닌 이름의 판정
//
// @desc  우리 클래스의 요소나 수정자에 구조나 치수의 낱말이 있는 경우, 참을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const isStructureName = (className: string): boolean => {
	const [, , element = "", modifier = ""] = own_class.exec(className) ?? [];
	const words = [element, modifier].flatMap((part) => part.replace(role_word, "").split(/(?=[A-Z])/)).map((word) => word.toLowerCase());

	return words.some((word) => structure_words.has(word) || size_word.test(word));
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일에 적힌 클래스의 목록
//
// @desc  스타일시트는 선택자의 클래스를, TSX는 `className`의 문자열에 적힌 클래스를 위치와 함께 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const listWrittenClasses = (file: CheckedFile): {name: string; start: number}[] => {
	const root = parseStyle(file);
	if (root) return listRules(root).flatMap((rule) => listClassNames(rule.selector).map((name) => ({name, start: startOf(rule)})));

	return listAttributes(file.program, "className").flatMap((attribute) => {
		const written: {name: string; start: number}[] = [];

		visitNodes<Node>(attribute.value, (node) => {
			const isText = node.type === "Literal" && typeof node.value === "string";
			if (!isText && node.type !== "TemplateElement") return;

			const text = node.type === "Literal" ? String(node.value) : (node as {value: {raw: string}}).value.raw;

			for (const name of text.split(/\s+/)) written.push({name, start: node.start});
		});

		return written;
	});
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 요소와 수정자 이름의 검사
//
// @desc  구조나 치수로 지은 클래스를 파일에서 처음 적은 위치에 하나씩 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const faults = new Map<string, Fault>();

	for (const written of listWrittenClasses(file)) {
		if (faults.has(written.name) || !isStructureName(written.name)) continue;

		faults.set(written.name, {
			start: written.start,
			message: `\`${written.name}\`을 UI 역할로 다시 짓습니다. wrapper, box, inner, gap12 대신 \`card__toolbar\`, \`card__body--dense\`처럼 씁니다`,
		});
	}

	return [...faults.values()];
};
