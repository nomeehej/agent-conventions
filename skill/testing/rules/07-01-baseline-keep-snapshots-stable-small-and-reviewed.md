---
layer: full
readWhen: 기준값을 만들거나 정규화할 때
---

# 골든과 snapshot 기준값의 크기, 정규화, 갱신 검토

snapshot과 골든은 손으로 적기 어려운 큰 구조에만 쓰고, 일괄 갱신 없이 diff를 검토해 갱신합니다.

기준값은 안정된 입력에서 만든 검토 가능한 크기의 결과를 저장합니다.
손으로 적어 읽을 수 있는 크기의 기대값은 `toStrictEqual`로 적습니다.
큰 snapshot만으로 핵심 경계값의 구체적인 단언을 대신하지 않습니다.

## 정규화

무작위 값, 생성 시각, 무관한 런타임 정보는 통제하고 계약에 필요한 필드는 비교에 남깁니다.
정규화는 계약과 무관한 차이만 제거하고 숨겨지는 중요한 속성은 별도 단언으로 보완합니다.
긴 문자열을 길이로 바꾸거나 필드를 지우면 같은 길이의 잘못된 결과도 통과할 수 있기 때문입니다.

## 기준값 갱신

```mermaid
flowchart LR
	q1{"의도한 동작<br>변경인가?"} -- 아니요 --> r1("갱신하지 않고<br>실패 원인을 확인")
	q1 -- 예 --> q2{"정규화가 계약 필드를<br>숨기는가?"} -- 예 --> r2("별도 단언으로 보완한 뒤<br>diff 검토와 갱신")
	q2 -- 아니요 --> r3("diff 검토 뒤<br>기준값 갱신")
```

기준값 변경은 의도한 동작 변경을 확인한 뒤 diff를 검토합니다.
실패를 없애려고 일괄 갱신하지 않고 기준값 파일을 관련 변경과 함께 검토 대상으로 남깁니다.
새 기준값은 첫 생성 뒤 출력을 계약과 손으로 대조합니다.

참고: [Vitest 문서: snapshot 커밋과 리뷰](https://vitest.dev/guide/snapshot),
[Kent C. Dodds: 효과적인 snapshot 테스트](https://kentcdodds.com/blog/effective-snapshot-testing).

**Incorrect 1 (결과 문자열의 길이만 비교해 내용 변경을 놓칩니다):**

```ts
// test/_golden/order-rows.test.ts
import { expect, test } from "vitest";

import type { OrderDto } from "@/service/orders";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

test("주문 행이 기준값과 같습니다", () => {
	const orders = [
		{ id: "order-1", quantity: 2, status: "open" },
		{ id: "order-2", quantity: 0, status: "closed" },
		{ id: "order-3", quantity: 1234, status: "open" },
	] satisfies OrderDto[];

	const rows = orders.map(buildOrderRow);

	expect(JSON.stringify(rows).length).toMatchInlineSnapshot("125");
});
```

**Correct 1 (계약에 필요한 구조와 값을 기준값에 남깁니다):**

```ts
// test/_golden/order-rows.test.ts
import { expect, test } from "vitest";

import type { OrderDto } from "@/service/orders";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

test("주문 행이 기준값과 같습니다", () => {
	const orders = [
		{ id: "order-1", quantity: 2, status: "open" },
		{ id: "order-2", quantity: 0, status: "closed" },
		{ id: "order-3", quantity: 1234, status: "open" },
	] satisfies OrderDto[];

	const rows = orders.map(buildOrderRow);

	expect(rows).toMatchInlineSnapshot(`
		[
		  {
		    "id": "order-1",
		    "quantityLabel": "2.00",
		  },
		  {
		    "id": "order-2",
		    "quantityLabel": "0.00",
		  },
		  {
		    "id": "order-3",
		    "quantityLabel": "1,234.00",
		  },
		]
	`);
});
```
