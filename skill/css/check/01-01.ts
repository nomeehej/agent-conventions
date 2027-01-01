import type {Node} from "oxc-parser";

import type {RuleCheck} from "../../check-kit/rules.ts";
import {visitNodes} from "../../check-kit/tree.ts";

const module_style = /\.module\.css(?:\?.*)?$/;
const message =
	'CSS Modules를 쓰지 않습니다. `.css` 파일을 `import "./products-page.css"`로 가져오고 `clsx("productsPage__hero")`처럼 씁니다';

// -----------------------------------------------------------------------------------------------------------------------------------------
// CSS Modules의 파일과 가져오기 검사
//
// @desc  `.module.css` 파일과 그 파일을 가져오거나 다시 내보내는 문장을 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	if (module_style.test(file.path)) return [{start: 0, message}];

	const faults: {start: number; message: string}[] = [];

	visitNodes<Node>(file.program, (node) => {
		const isSourced =
			node.type === "ImportDeclaration" ||
			node.type === "ImportExpression" ||
			node.type === "ExportNamedDeclaration" ||
			node.type === "ExportAllDeclaration";
		if (!isSourced) return;

		const source = node.source;

		if (source?.type === "Literal" && module_style.test(String(source.value))) faults.push({start: node.start, message});
	});

	return faults;
};
