---
layer: full
readWhen: 고친 결함을 재현할 때
---

# 회귀 테스트의 원래 결함 검출 확인

버그를 막는 테스트는 결함이 있는 상태에서 그 결함 때문에 실패하고 수정 뒤 통과하는지 확인합니다.
재현하지 못하면 그대로 보고하고, 이를 모든 변경의 TDD 의무로 넓히지 않습니다.

가져오기 오류, 서버 시작 실패처럼 다른 원인의 실패를 재현 근거로 삼지 않습니다.

```mermaid
flowchart LR
	q1{"결함이 있는 상태에서<br>그 결함 때문에 실패하는가?"} -- 아니요 --> r1("재현부터 다시, 안 되면<br>범위와 불확실성을 보고")
	q1 -- 예 --> q2{"수정 뒤<br>통과하는가?"} -- 예 --> r2("회귀 테스트로 확정")
	q2 -- 아니요 --> r3("수정이나 테스트를<br>다시 봄")
```

이미 수정했다면 격리된 임시 변경이나 별도 환경에서 결함을 재현하고 정상 상태를 복구합니다.
동시 작업을 되돌리거나 사용자 변경을 지우지 않습니다.
실패를 재현할 수 없으면 확인한 범위와 남은 불확실성을 그대로 보고합니다.
프로젝트와 요청이 정한 테스트 범위를 따릅니다.
이 규칙을 모든 변경의 일괄 TDD 의무로 넓히지 않습니다.

참고: [Vitest 문서: 버그를 테스트로 재현](https://vitest.dev/guide/learn/testing-in-practice#fixing-bugs-with-tests).

**Incorrect 1 (호출이 예외를 던지지 않는지만 확인합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("0도 수량으로 처리합니다", () => {
	expect(() => formatQuantity(0)).not.toThrow();
});
```

**Correct 1 (원래 결함인 0의 빈 값 처리를 구체적인 결과로 검출합니다):**

```ts
// src/util/number/format-quantity.test.ts
import { expect, test } from "vitest";

import { formatQuantity } from "@/util/number/format-quantity";

test("0도 수량으로 처리합니다", () => {
	const label = formatQuantity(0);

	expect(label).toBe("0.00");
});
```
