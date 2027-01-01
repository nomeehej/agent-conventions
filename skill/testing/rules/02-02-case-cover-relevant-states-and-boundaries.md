---
layer: brief
---

# 계약에 해당하는 상태와 경계값 선택

바꾼 계약에 해당하는 상태와 경계값(범위의 안팎, 빈 결과, 오류, 마지막 항목)을 사례로 둡니다.
0건 성공과 요청 실패는 다른 사례이며, 타입이 막는 잘못된 입력과 처리 분기가 없는 상태 코드는 넣지 않습니다.

가능한 모든 값을 늘어놓거나 타입이 보장하는 내부 입력에 임의의 잘못된 값을 넣지 않습니다.

| 계약 | 검토할 사례 |
| --- | --- |
| 범위, 반올림, 날짜 | 하한과 상한의 안팎, 0, 음수, 월말처럼 판정이 바뀌는 값 |
| 목록, 선택 | 성공, 빈 결과, 선택 없음, 마지막 항목 처리 |
| 비동기 화면 | 대기, 빈 결과, 성공, 오류, 계약에 있는 재시도와 부분 실패 |
| 입력, 상호작용 | 유효성, 비활성화, 키보드와 포커스 등 직접 구현한 동작 |

0건인 성공 응답과 요청 실패는 별개 상태로 봅니다.
오류 코드와 경계 조합은 실제 처리 분기가 있는 것만 선택합니다.
모든 상태 코드를 일괄로 테스트하지 않습니다.

참고: [Vitest 문서: 경계값과 오류 경로 테스트](https://vitest.dev/guide/learn/testing-in-practice#testing-edge-cases).

**Incorrect 1 (양수 정상 입력만 확인합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("양수 수량을 표시합니다", () => {
	const label = formatQuantity(1234);

	expect(label).toBe("1,234.00");
});
```

**Correct 1 (0과 빈 값의 서로 다른 계약을 이름별로 확인합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test.each([
	{ name: "양수", value: 1234, expected: "1,234.00" },
	{ name: "0", value: 0, expected: "0.00" },
	{ name: "빈 값", value: null, expected: "-" },
])("$name 수량은 $expected로 표시합니다", (input) => {
	const label = formatQuantity(input.value);

	expect(label).toBe(input.expected);
});
```
