---
layer: brief
checkedBy: `check.ts --rule 1.7`(객체 리터럴의 `type` 별칭, 호출 시그니처 하나만 둔 `interface`. 문자열 리터럴 필드로 구분하는 객체는 제외)
---

# 객체 계약의 `interface`와 타입 조합의 `type` 구분

객체 계약은 `interface`, 유니언, 튜플, 함수 시그니처, 매핑, 조건부, 계산, 교차 타입은 `type`입니다.
조합에서만 쓰는 객체도 `type`이며, 외부와 생성된 계약은 그대로 둡니다.

```ts
type UserRole = "admin" | "member";
```

`Draft`, `State` 같은 역할어가 아니라 선언이 나타내는 계약을 기준으로 선택합니다.

| 선언 대상 | 형식 |
| --- | --- |
| 이름이 있고 필드를 직접 읽는 독립 객체 | `interface` |
| 리터럴 유니언, 기본 타입, 튜플 별칭, 함수 시그니처 | `type` |
| 매핑, 조건부 타입, 필드가 없는 인덱스 접근 별칭 | `type` |
| `Omit`, `Record` 같은 계산, 다른 타입과의 교차 | `type` |
| 유니언, 교차 조합에서만 쓰는 객체 | `type` |

형식을 맞추려고 별칭을 만들거나 객체 형태를 전부 `interface`로 바꾸지 않습니다.
추론되는 익명 결과와 외부, 생성된 계약은 그대로 둡니다.

참고: [Google TS: 객체 타입은 interface](https://google.github.io/styleguide/tsguide.html#prefer-interfaces),
[TS 핸드북: 타입 별칭과 interface의 차이](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).

**Incorrect 1 (독립된 필드 계약을 객체 `type` 별칭으로 선언합니다):**

```ts
type ProductSummary = {
	id: string;
	name: string;
};
```

**Correct 1 (필드 계약은 `interface`, 타입 조합은 `type`으로 구분합니다):**

```ts
interface ProductSummary {
	id: string;
	name: string;
}

type ProductMode = "list" | "grid";

type EditableCategoryNode = Omit<ProductCategoryNode, "children"> & {
	children: EditableCategoryNode[];
};
```
