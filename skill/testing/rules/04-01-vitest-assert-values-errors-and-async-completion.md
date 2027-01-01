---
layer: brief
---

# 계약에 맞는 matcher 선택과 비동기 단언의 완료 대기

matcher는 계약(`toStrictEqual`, 부분 비교, `toThrow`)에 맞추고 Promise 단언은 `await`합니다.
단언이 실행되지 않을 수 있는 `catch` 블록으로 예외를 검사하지 않습니다.

값과 오류는 계약에 맞는 matcher로 확인합니다.
비동기 단언은 완료까지 기다립니다.

| 계약 | 확인하는 방법 |
| --- | --- |
| 값의 동일성 | `toBe` |
| 전체 구조의 정확성 | `toStrictEqual` |
| 일부 필드만 | 부분 비교. 그 밖의 필드까지 고정하지 않습니다 |
| 동기 예외 | 함수를 넘겨 `toThrow`로 검사합니다 |
| Promise의 성공과 거부 | `resolves`와 `rejects`를 `await`합니다 |

오류가 없으면 단언도 실행되지 않는 `catch` 블록으로 예외 검사를 대신하지 않습니다.
테스트 종료 후에도 남는 Promise나 처리되지 않은 rejection이 없도록 비동기 작업을 기다립니다.
Jest 전역이나 다른 러너의 API를 섞지 않고 `vitest`에서 가져온 API와 프로젝트 설정을 사용합니다.

참고: [Vitest 문서: 비동기 코드 테스트, resolves, rejects, assertion 개수](https://vitest.dev/guide/learn/async),
[Vitest 문서: expect의 toBe, toStrictEqual, toThrow, rejects](https://vitest.dev/api/expect#tostrictequal).

**Incorrect 1 (Promise가 성공해도 catch의 단언이 실행되지 않아 통과합니다):**

```ts
// src/service/orders.test.ts
import { expect, test } from "vitest";

import { getOrder } from "@/service/orders";

test("없는 주문은 오류로 거부됩니다", async () => {
	const request = getOrder("missing");

	await request.catch((error: unknown) => {
		expect(error).toBeDefined();
	});
});
```

**Correct 1 (거부와 오류 문구를 await한 matcher로 확인합니다):**

```ts
// src/service/orders.test.ts
import { expect, test } from "vitest";

import { getOrder } from "@/service/orders";

test("없는 주문은 오류로 거부됩니다", async () => {
	const request = getOrder("missing");

	await expect(request).rejects.toThrow("주문이 없습니다");
});
```
