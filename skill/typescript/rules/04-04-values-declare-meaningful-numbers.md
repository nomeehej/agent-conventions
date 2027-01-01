---
layer: brief
checkedBy: Biome(`noMagicNumbers`)
---

# 의미 있는 숫자의 상수 선언

뜻이 있는 숫자는 작아도, 객체 속성과 기본 매개변수에서도 `<주제>_<이름>` 상수로 선언합니다.
일반 연산의 `0`, `1`, `2`, 인덱스, 단위의 `10`, `24`, `60`, 테스트의 표본과 기대값은 그대로 적습니다.

한 파일만 쓰는 숫자는 그 파일 위쪽에 `snake_case` 주제 접두사 이름으로 선언합니다.
다른 파일도 쓰게 되면 소유자를 지워도 남는 숫자는 루트 `constant`에 둡니다.
소유자와 함께 사라지는 숫자는 소유자의 `_constant`에 둡니다.
배치는 2.1이 정합니다.

| 숫자의 용도 | 처리 |
| --- | --- |
| 재시도 횟수 `3`, 페이지 크기 `20` 등 제품 정책 | 작거나 흔한 숫자여도 상수로 선언합니다 |
| 일반 연산의 `0`, `1`, `2`, 단위 변환의 `10`, `24`, `60` | 그대로 적습니다 |
| 그 밖의 단위 변환 `1000`, `100` | `time_ms_per_second`처럼 이름 상수로 선언합니다 |
| 배열 인덱스, 선언 초기값, 상수 선언 자신의 값 | 그대로 적습니다 |
| 테스트의 표본값, 경계값, 기대값 | 직접 적습니다. 기대값을 제품 정책 상수에서 가져와 함께 바뀌게 하지 않습니다 |
| `??`, `\|\|` 오른쪽이나 기본 매개변수 | 5.1을 따릅니다 |
| 여러 숫자가 한 뜻을 이룸 | 배열 대신 `{first: 0x1100, last: 0x115f}`처럼 이름 있는 객체 필드로 둡니다 |

참고: [Biome 문서: noMagicNumbers 규칙](https://biomejs.dev/linter/rules/no-magic-numbers/).

**Incorrect 1 (뜻이 있는 숫자를 쓰는 자리에 그대로 적습니다):**

```ts
// page/products/products-page.tsx
const responseProductListSuspense = useSuspenseQuery({...productListQueryOptions(), retry: 42});
```

**Correct 1 (한 파일만 쓰는 숫자는 그 파일 위쪽에 선언하고 쓰는 자리에서 이름을 가리킵니다):**

```ts
// page/products/products-page.tsx

const retry_max_attempts = 42;

const responseProductListSuspense = useSuspenseQuery({...productListQueryOptions(), retry: retry_max_attempts});
```

**Incorrect 2 (뜻이 없는 숫자에까지 이름을 붙입니다):**

```ts
// page/products/products-page.tsx
const table_first_row_index = 0;
const table_page_step = 1;

toggleSelection(rows[table_first_row_index]?.id);
setPage(urlParams.page + table_page_step);
```

**Correct 2 (뜻이 없는 숫자는 그대로 둡니다):**

```ts
// page/products/products-page.tsx
toggleSelection(rows[0]?.id);
setPage(urlParams.page + 1);
```

**Correct (다른 파일도 쓰게 된 숫자는 `constant`로 옮겨 함께 사용합니다):**

```ts
// constant/retry.ts

export const retry_max_attempts = 42;
```

```ts
// page/products/products-page.tsx
import {retry_max_attempts} from "@/constant/retry";
```
