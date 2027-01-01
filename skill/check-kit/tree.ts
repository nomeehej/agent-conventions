// -----------------------------------------------------------------------------------------------------------------------------------------
// 검사가 이름으로 읽는 구문 노드
//
// expression  화살표 함수에서는 식 본문인지를 나타내는 값입니다.
// body        블록과 파일에서는 문장의 목록이고, 함수와 반복문에서는 노드 하나입니다.
// consequent  if에서는 노드 하나이고, case에서는 문장의 목록입니다.
//
// @caution  종류에 따라 값이 달라지는 항목은, 읽는 곳에서 타입을 단언합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SyntaxNode {
	type: string;
	start: number;
	end: number;
	name?: string;
	computed?: boolean;
	async?: boolean;
	generator?: boolean;
	id?: SyntaxNode | null;
	init?: SyntaxNode | null;
	test?: SyntaxNode | null;
	left?: SyntaxNode | null;
	param?: SyntaxNode | null;
	argument?: SyntaxNode | null;
	alternate?: SyntaxNode | null;
	declaration?: SyntaxNode | null;
	source?: SyntaxNode | null;
	key?: SyntaxNode | null;
	value?: SyntaxNode | null;
	callee?: SyntaxNode;
	object?: SyntaxNode;
	property?: SyntaxNode;
	local?: SyntaxNode;
	returnType?: SyntaxNode | null;
	typeAnnotation?: SyntaxNode;
	expression?: SyntaxNode | boolean;
	body?: SyntaxNode | SyntaxNode[] | null;
	consequent?: SyntaxNode | SyntaxNode[];
	arguments?: SyntaxNode[];
	cases?: SyntaxNode[];
	declarations?: SyntaxNode[];
	elements?: (SyntaxNode | null)[];
	params?: SyntaxNode[];
	properties?: SyntaxNode[];
	specifiers?: SyntaxNode[];
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 노드의 판정
//
// @desc  값이 객체인 경우, 구문 노드로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const isNode = (value: unknown): value is SyntaxNode => value !== null && typeof value === "object";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 트리 순회
//
// @desc     항목을 readNext에 전달하고, 반환된 다음 항목을 반환된 순서대로 이어서 전달합니다.
// @caution  재귀로 순회하면, 항이 수천 개인 식에서 호출 스택이 초과됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const walkTree = <Item>(root: Item, readNext: (item: Item) => Item[]): void => {
	const waiting = [root];

	while (waiting.length > 0) for (const next of readNext(waiting.pop() as Item).toReversed()) waiting.push(next);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 구문 트리 순회
//
// @desc     노드와 모든 자식 노드를 코드의 순서대로 visit에 전달하며, CSS 파일처럼 구문 트리가 없는 경우에는 전달하지 않습니다.
// @caution  방문하는 노드의 타입은 호출하는 곳에서 정하며, 확인하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const visitNodes = <Visited = SyntaxNode>(root: unknown, visit: (node: Visited) => void): void => {
	if (!isNode(root)) return;

	walkTree(root, (node) => {
		if (typeof node.type === "string") visit(node as Visited);

		return Object.values(node).filter(isNode);
	});
};
