---
layer: brief
checkedBy: `check.ts --rule 3.7`(겹친 삼항, 맨 위 변수의 `let` 재할당과 `push`. `await`하는 반복, 꺼내기도 하는 배열, 콜백이 읽는 값은 제외)
---

# 넓은 스코프의 `let` 재할당과 `push` 누적 금지

모듈과 함수의 최상위 변수를 `let` 재할당, `push`로 채우지 않고 삼항을 겹치지 않습니다.
두 갈래는 삼항, 셋 이상은 `return`하는 함수, 조건부 항목은 조건부 스프레드나 `filter`로 쓰며,
블록 안에서만 쓰는 누적은 괜찮습니다.

```ts
const roles = ["member", ...(user.role === "admin" ? ["admin"] : [])];
```

```mermaid
flowchart LR
	q1{"목록에 조건부<br>항목을 넣는가?"} -- 아니요 --> q2{"값 하나가 두 분기로<br>갈리는가?"} -- 예 --> r2("삼항 하나")
	q1 -- 예 --> q3{"조건이 하나인가?"} -- 예 --> r1("조건부 스프레드")
	q3 -- 아니요 --> r4("표를 만들고 filter")
	q2 -- 아니요 --> r3("분기마다 return 으로<br>끝나는 함수로 추출")
```

추출 여부는 3.3을 따릅니다.
함수 이름은 3.9를 따릅니다.

참고: [Airbnb JS 가이드: 참조는 const로](https://github.com/airbnb/javascript#references--prefer-const),
[Biome 문서: noNestedTernary](https://biomejs.dev/linter/rules/no-nested-ternary/javascript/).

**Incorrect 1 (삼항 안에 삼항을 넣어 값 하나를 선택합니다):**

```ts
const statusLabel = order.isCancelled ? "취소" : order.isDueSoon ? "임박" : "진행";
```

**Correct 1 (분기가 셋이면 `return`으로 끝나는 함수로 뺍니다):**

```ts
// page/orders/_function/get-status-label.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 상태의 문구 선택
//
// @desc        주문의 취소 여부와 마감 임박 여부에 따라 목록에 표시되는 문구를 반환합니다.
// @constraint  취소된 주문은 마감이 임박한 경우에도 취소로 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const getStatusLabel = (order: OrderRow): StatusLabel => {
	if (order.isCancelled) return "취소";
	if (order.isDueSoon) return "임박";

	return "진행";
};
```

**Incorrect 2 (목록 조립에서 조건 둘이 얽히자 삼항을 겹칩니다):**

```ts
const visibleTabs = canManageItems
	? canInviteMembers
		? ["overview", "items", "members"]
		: ["overview", "items"]
	: canInviteMembers
		? ["overview", "members"]
		: ["overview"];
```

**Correct 2 (조건이 둘 이상인 목록은 표로 두고 걸러 냅니다):**

```ts
const visibleTabs = [
	{id: "overview", isVisible: true},
	{id: "items", isVisible: canManageItems},
	{id: "members", isVisible: canInviteMembers},
]
	.filter((tab) => tab.isVisible)
	.map((tab) => tab.id);
```
