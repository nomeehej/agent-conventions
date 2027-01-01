---
layer: brief
checkedBy: Biome(`any`, `!`)
---

# 타입 단언 대신 `unknown` 좁히기

모르는 값은 `unknown`으로 받아 좁히고 앱 밖의 값은 스키마로 검증합니다.
`as`, `!`, `any`, `@ts-expect-error`로 검사를 우회하지 않으며, 라이브러리 타입이 틀려 필요하면 이유를 남깁니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"앱 밖에서<br>들어온 값인가?"} -- 아니요 --> q2{"외부 패키지나 표준 라이브러리의<br>타입이 실제 동작과 다른가?"} -- 예 --> r2("단언 위에<br>확인할 수 있는 이유")
	q1 -- 예 --> r1("스키마로 검증하고<br>결과에서 타입을 얻음")
	q2 -- 아니요 --> r3("분기로 좁히거나<br>계약을 고침")
```

저장소, 메시지, URL, 검증하지 않은 응답이 앱 밖의 값입니다.

## 표기별 보장 범위

| 표기 | 보장하는 것과 한계 |
| --- | --- |
| `as`, `!` | 실행 중 값을 검증하지 않습니다 |
| `any` | 이후 타입 검사를 약화합니다 |
| `@ts-expect-error` | 다음 줄 오류를 억제합니다. 해당 오류가 없어지면 오류를 보고합니다 |
| `as const` | 리터럴 추론과 읽기 전용 표기를 유지합니다. 금지 대상이 아닙니다 |
| `satisfies` | 식이 계약에 맞는지 검사합니다. 대상 타입으로 전체를 넓히지는 않습니다. 문맥 추론에는 영향을 줄 수 있습니다 |

## 유의 사항

- 예외의 근거는 comment 3.3을 따릅니다.
- "타입이 이상해서"는 확인할 수 있는 근거가 아닙니다.
- `any`와 `!`는 7.1로 막습니다.
- `as`와 `@ts-expect-error`는 리뷰합니다.

참고: [TS 핸드북: unknown 타입](https://www.typescriptlang.org/docs/handbook/2/functions.html#unknown),
[Google TS: 타입과 non-null 단언](https://google.github.io/styleguide/tsguide.html#type-and-non-nullability-assertions).

**Incorrect 1 (앱 밖에서 온 값을 단언으로 통과시킵니다):**

```ts
const storedFilter = JSON.parse(localStorage.getItem("product-filter") as string) as ProductFilter;
```

**Correct 1 (앱 밖에서 온 값은 좁히기 함수를 통과한 뒤에 씁니다):**

```ts
const storedValue = localStorage.getItem("product-filter");
const parsedFilter: unknown = storedValue === null ? undefined : JSON.parse(storedValue);

const storedFilter = isProductFilter(parsedFilter) ? parsedFilter : undefined;
```

**Incorrect 2 (`!`로 없을 수 있다는 사실을 지웁니다):**

```ts
const firstProduct = products.find((product) => product.status === "active")!;
```

**Correct 2 (없을 수 있으면 그대로 드러냅니다):**

```ts
const firstProduct = products.find((product) => product.status === "active");
if (!firstProduct) throw new NoActiveProductError();
```
