---
layer: brief
checkedBy: Biome(`enum`)
---

# `enum` 대신 `as const` 객체 사용

직접 선언하는 값 집합은 `enum` 대신 `as const` 객체로 선언합니다.
기존 `enum`을 옮기면 직렬화 값을 보존하고, 외부 패키지의 `enum`은 그대로 씁니다.

`enum` 선언은 7.1의 `style/noEnum`이 막습니다.

| 상황 | 처리 |
| --- | --- |
| 외부 패키지의 `enum`을 그대로 전달함 | 외부 계약을 유지합니다 |
| 기존 `enum`을 객체로 옮김 | 직렬화 값과 공개 타입을 보존하고 숫자 `enum`의 역방향 조회 사용처를 확인합니다 |
| 기존 계약에 맞는 값 집합인지도 검사함 | `as const satisfies 기존계약`을 씁니다 |
| 리터럴 추론, 읽기 전용 속성이 필요 없음 | `as const`를 불필요하게 붙이지 않습니다 |

참고: [TS 핸드북: 객체와 enum 비교](https://www.typescriptlang.org/docs/handbook/enums.html#objects-vs-enums),
[tsconfig 문서: erasableSyntaxOnly](https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly).

**Incorrect 1 (`enum`을 직접 씁니다):**

```ts
enum ProductStatus {
	pending = "pending",
	passed = "passed",
	failed = "failed",
}
```

**Correct 1 (객체 리터럴과 타입 추출을 조합합니다):**

```ts
const product_status = {
	pending: "pending",
	passed: "passed",
	failed: "failed",
} as const;

type ProductStatus = (typeof product_status)[keyof typeof product_status];
```
