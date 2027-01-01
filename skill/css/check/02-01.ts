import {basename} from "node:path";

import type {Fault, RuleCheck} from "../../check-kit/rules.ts";
import {listAncestors, listClassNames, listRules, own_class, parseStyle, splitSelectors, startOf} from "./style.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 블록 이름 검사의 상수
//
// global_style  전역 스타일의 폴더와 파일입니다. 라이브러리가 그리는 마크업의 클래스를 덮을 수 있으므로 검사하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const global_style = /(?:^|\/)(?:styles?\/|(?:global|reset|theme|tokens?)\.css$)/;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일의 블록 이름
//
// @desc     파일 이름을 camelCase로 옮긴 블록이나 `Page`를 붙인 블록을 반환하며, 없는 경우 가장 많이 쓴 블록을 반환합니다.
// @example  ("page/product-detail/chart-card.css", …) → "chartCard"
// -----------------------------------------------------------------------------------------------------------------------------------------
const getFileBlock = (path: string, blocks: string[]): string | undefined => {
	const named = basename(path, ".css").replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase());
	const matched = [named, `${named}Page`].find((block) => blocks.includes(block));
	const countOf = (block: string) => blocks.filter((other) => other === block).length;

	return matched ?? blocks.toSorted((left, right) => countOf(right) - countOf(left))[0];
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 파일마다 블록 하나의 검사
//
// @desc        최상위 선택자의 첫 클래스로 파일의 블록을 정하고, 그 블록이 없는 선택자의 다른 블록을 하나씩 반환합니다.
// @constraint  블록 안에서 `&`로 지정한 다른 소유자의 클래스는 세지 않습니다.
// @constraint  `.layout__root--collapsed .sidebar__item`처럼 조상만 다른 블록인 선택자는 2.2의 대상이므로 제외합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const root = parseStyle(file);
	if (root === undefined || global_style.test(file.path)) return [];

	const declared = listRules(root)
		.filter((rule) => listAncestors(rule).every((node) => node.type !== "rule"))
		.flatMap((rule) =>
			splitSelectors(rule.selector).flatMap((selector) => {
				const classes = listClassNames(selector).flatMap((name) => {
					const [, block] = own_class.exec(name) ?? [];

					return block ? [{block, name}] : [];
				});

				return classes.length > 0 ? [{classes, start: startOf(rule)}] : [];
			}),
		);
	const owner = getFileBlock(
		file.path,
		declared.flatMap((found) => found.classes.slice(0, 1).map((item) => item.block)),
	);
	const faults = new Map<string, Fault>();

	for (const found of declared) {
		const [first] = found.classes;
		if (first === undefined || found.classes.some((item) => item.block === owner) || faults.has(first.block)) continue;

		faults.set(first.block, {
			start: found.start,
			message: `파일마다 블록은 하나(\`${owner}\`)입니다. \`.${first.name}\`은 \`${owner}__…\`로 짓거나 \`& .${first.name}\`으로 내 블록 안에 둡니다`,
		});
	}

	return [...faults.values()];
};
