---
layer: brief
---

# 구현과 독립된 계약에서 정하는 기대값

기대값은 요구사항, 손으로 확인한 예, 불변 관계에서 정하고 구체적인 값은 리터럴로 적습니다.
검증 대상 함수를 다시 부르거나 제품의 계산식과 상수를 가져와 만들지 않습니다.

명시적인 불변 관계도 기대값의 출처입니다.

```mermaid
flowchart LR
	q1{"구체적인 값이<br>계약인가?"} -- 예 --> r1("값과 구조를 단언")
	q1 -- 아니요 --> q2{"관계가<br>계약인가?"} -- 예 --> r2("관계와 실패 입력을<br>드러내 단언")
	q2 -- 아니요 --> r3("존재나 참 여부를 단언")
```

| 계약 | 단언 |
| --- | --- |
| 구체적인 값 | 그 값과 구조를 확인합니다 |
| 관계 | 정렬 순서, 합계 보존처럼 그 관계와 실패 입력을 분명히 드러냅니다 |
| 존재나 참 여부 | 존재 단언을 사용합니다. 다른 계약에는 사용하지 않습니다 |

기준값 갱신은 7.1을 따릅니다.

참고: [Google Testing Blog:
테스트에 로직을 넣지 않기](https://testing.googleblog.com/2014/07/testing-on-toilet-dont-put-logic-in.html),
[Vitest 문서: 계약 기준으로 테스트 정하기](https://vitest.dev/guide/learn/testing-in-practice#what-to-test).

**Incorrect 1 (검증 대상 함수를 기대값에서도 호출합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("수량을 표시합니다", () => {
	const label = formatQuantity(1234);

	expect(label).toBe(formatQuantity(1234));
});
```

**Correct 1 (직접 확인한 출력값과 비교합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("수량을 표시합니다", () => {
	const label = formatQuantity(1234);

	expect(label).toBe("1,234.00");
});
```
