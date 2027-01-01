---
layer: brief
---

# 필요한 의존성만 대체하는 mock 범위

검증 대상과 그 계약의 로직은 실제로 실행하고 시간, 파일, 네트워크 응답 같은 경계만 타입이 맞는 mock으로 대체합니다.
호출 순서는 단언하지 않으며, 인자와 횟수는 callback이나 외부 부수효과처럼 호출이 결과인 곳에만 단언합니다.

네트워크 응답은 6.1대로 응답 경계에서 바꿉니다.

```mermaid
flowchart LR
	q1{"검증 대상의 계약에<br>든 로직인가?"} -- 예 --> r1("실제로 실행")
	q1 -- 아니요 --> q2{"시간, 파일처럼 통제가<br>필요한 경계인가?"} -- 예 --> r2("그 경계만 대체")
	q2 -- 아니요 --> r3("그대로 실행, 호출 순서에<br>기대값을 묶지 않음")
```

모듈을 대체할 때는 실제 export 계약에 맞는 mock을 만들고 타입 검사가 되는 import 형태를 사용합니다.
`vi.mock(import(...))`를 경로 별칭과 함께 쓰면 mock 팩터리 반환 타입이 실제로 검사되는지 확인합니다.
결과로 관찰할 수 없는 외부 부수효과가 계약일 때는 호출 인자와 횟수를 검사할 수 있습니다.
외부 결과가 같은 내부 리팩터링에서는 테스트가 그대로 통과해야 합니다.

참고: [Vitest 문서: 목킹하지 말아야 할 것](https://vitest.dev/guide/learn/testing-in-practice#what-not-to-mock),
[Software Engineering at Google: 상태를 검증하고 상호작용 검증은
피하기](https://abseil.io/resources/swe-book/html/ch12.html#test_statecomma_not_interactions),
[Vitest 문서: vi.mock API](https://vitest.dev/api/vi#vi-mock).

**Incorrect 1 (검증할 함수 자체를 대체하고 대체값을 확인합니다):**

```ts
// src/page/orders/_function/build-order-row.test.ts
import { expect, test, vi } from "vitest";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

vi.mock(import("@/page/orders/_function/build-order-row"), () => ({
	buildOrderRow: vi.fn(() => ({ id: "order-1", quantityLabel: "2.00" })),
}));

test("수량을 표시용 행으로 변환합니다", () => {
	const row = buildOrderRow({ id: "order-1", quantity: 2, status: "open" });

	expect(row).toStrictEqual({ id: "order-1", quantityLabel: "2.00" });
});
```

**Correct 1 (검증 대상 모듈의 mock을 지우고 실제 변환을 실행합니다):**

```ts
// src/page/orders/_function/build-order-row.test.ts
import { expect, test } from "vitest";

import { buildOrderRow } from "@/page/orders/_function/build-order-row";

test("수량을 표시용 행으로 변환합니다", () => {
	const row = buildOrderRow({ id: "order-1", quantity: 2, status: "open" });

	expect(row).toStrictEqual({ id: "order-1", quantityLabel: "2.00" });
});
```
