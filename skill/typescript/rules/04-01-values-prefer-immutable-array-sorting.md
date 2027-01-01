---
layer: brief
checkedBy: `check.ts --rule 4.1`(인자가 없거나 비교 함수의 이름이나 식을 넘긴 `.sort`)
---

# 원본을 바꾸지 않는 배열 정렬

`.sort()` 대신 `sortBy`, `orderBy`, `.toSorted`를 씁니다.
원시값과 로케일 순서는 `.toSorted`입니다.

```ts
const rows = sortBy(orders, ["orderedAt", "id"]);
```

프롭스, 상태, 매개변수, 모듈 상수로 받은 배열은 물론 복사본이나 새로 만든 배열에도 같습니다.

```mermaid
flowchart LR
	q1{"객체 배열이고 기본 비교로<br>키를 적을 수 있는가?"} -- 예 --> q2{"모든 키가<br>오름차순인가?"} -- 예 --> r2("sortBy")
	q1 -- 아니요 --> r1("원시값 배열, 로케일 비교<br>.toSorted")
	q2 -- 아니요 --> r3("orderBy")
```

`sortBy`와 `orderBy`의 순서는 `localeCompare` 순서와 다릅니다.
문자열을 `<`로 비교하기 때문입니다.
로케일 순서가 필요하면 `.toSorted`에 비교 함수를 적습니다.
같은 키의 항목도 입력 순서와 무관하게 정렬해야 하면 고유 ID를 마지막 정렬 키로 더합니다.
입력을 수정하지 않는 정렬 함수는 `readonly` 배열을 매개변수로 받습니다.

참고: [MDN: sort 메서드](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort),
[MDN: toSorted 메서드](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted),
[es-toolkit 문서: orderBy](https://es-toolkit.dev/reference/array/orderBy.html).

**Incorrect 1 (매개변수로 받은 배열을 제자리에서 바꿉니다):**

```ts
const sortProducts = (products: Product[]): Product[] => {
	return products.sort((left, right) => left.price - right.price);
};
```

**Correct 1 (키 기준 정렬은 `sortBy`를 씁니다):**

```ts
import {sortBy} from "es-toolkit";

const sortProducts = (products: readonly Product[]): Product[] => sortBy(products, ["price"]);
```

**Correct (방향이 섞이면 `orderBy`를 씁니다):**

```ts
import {orderBy} from "es-toolkit";

const sortProducts = (products: readonly Product[]): Product[] => orderBy(products, ["categoryId", "price"], ["asc", "desc"]);
```

**Correct (이름을 로케일 순서로 정렬해야 하면 비교 함수를 `.toSorted()`에 적습니다):**

```ts
const sortUsers = (users: readonly User[]): User[] => users.toSorted((left, right) => left.name.localeCompare(right.name));
```
