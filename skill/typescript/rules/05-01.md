---
layer: full
readWhen: `??`, `||`, 기본값을 쓰거나 바꿀 때
---

# 없음을 채우는 빈 값과 선언된 이름

없는 값은 `0`, `""`, `[]`가 사실일 때만 리터럴로 채우며 `0`, `""`는 조회 바로 뒤에만 적습니다.
다른 기본값은 선언된 이름을 씁니다.

그 밖의 값으로는 채우지 않고 없음을 타입에 남깁니다.

## 판단 기준

| 채우는 값 | 예 | 처리 |
| --- | --- | --- |
| 빈 값 | 처음 보는 키의 개수 `?? 0`, 범위 밖 줄 `?? ""`, 없는 목록 `?? []` | 리터럴로 적습니다 |
| 제품이 정한 기본값 | 페이지 크기, 문의 메일, 빈 값 표시 문자 | 선언된 이름을 참조합니다 |
| 사실이 아닌 값 | 응답에 없는 변화율의 `?? 0`, 없는 이름의 `?? ""` | 채우지 않습니다. 5.4에 따라 렌더하는 자리에서 한 번 분기합니다 |

빈 값은 `0`, `""`, `[]`입니다.
없을 때도 그 값이 사실이어야 합니다.
처음 보는 키의 개수는 0이지만 응답에 없는 변화율은 0%가 아닙니다.
`0`과 `""`는 `Map.get`, 인덱스 접근, `at`, `find` 같은 조회 바로 뒤에만 적습니다.
화면에 실제 값처럼 보이기 때문입니다.
빈 목록은 필드와 프롭 뒤에도 적습니다.
화면에 아무것도 보이지 않기 때문입니다.

## 기본값 표현

선언된 이름은 한 파일만 쓰면 그 파일 위쪽에, 여러 파일이 쓰면 `constant`나 소유자의 `_constant`에 둡니다.

| 기본값 표현 | 판정 |
| --- | --- |
| `orderCountByStatus.get(status) ?? 0`, `lines[index] ?? ""`처럼 조회 바로 뒤의 `0`, `""` | 통과 |
| `response.rows ?? []`, `props.tags ?? []` 같은 빈 목록 | 통과 |
| `summary.changeRate ?? 0`, `user.nickname ?? ""`처럼 필드, 프롭 뒤의 `0`, `""` | 위반 |
| `?? "help@example.com"`, `?? 10`, `\|\| "-"` | 위반 |
| `?? pagination_default_page_size`처럼 선언된 상수 | 통과 |
| 프롭으로 넘겨 참조가 같아야 하는 자리에 `?? empty_product_rows`처럼 `readonly` 타입으로 선언한 빈 배열, 빈 객체 상수 | 통과 |
| `?? undefined`로 `null`을 `undefined`로 바꾸는 계약 변환 | 통과 |
| 함수 안 `const fallback = "-"`처럼 주제 접두사 없는 지역 이름으로 리터럴만 옮김 | 위반 |
| 선언된 이름 둘을 합성한 파생값 | 통과 |
| `(size = 10) =>`, `{size = 10}` 같은 기본값 리터럴 | 위반 |
| `(size = pagination_default_page_size) =>` | 통과 |
| 삼항의 대체 리터럴 `value ? value : "-"`, `String(value ?? "")` | 위반 |

## 한 값에 한 번

한 값의 없음은 한 번만 채웁니다.

| 모양 | 처리 |
| --- | --- |
| `a ?? b ?? c`처럼 대체가 이어짐 | 여러 출처를 순서대로 따지는 판단입니다. `resolve`로 시작하는 함수의 `return` 분기로 적습니다 |
| 삼항의 가지 안에 `??`, `\|\|` | 경계에서 먼저 채우고 삼항에는 채워진 값만 둡니다 |
| 같은 값에 같은 대체를 여러 자리에서 반복 | 5.2에 따라 경계에서 한 번 채웁니다 |

## 없음으로 취급할 값

| 대체하려는 값 | 연산자 |
| --- | --- |
| `null`, `undefined`만 없음으로 취급 | `??` |
| `0`, `false`, 빈 문자열까지 없음으로 취급하는 계약 | `\|\|` |

## 유의 사항

- 선언된 이름이어도 기본값의 의미가 맞아야 합니다.
- `0`, `false`가 유효하면 `??`를 씁니다.
- 위반인 대체값은 `@exception`을 적기만 해서는 규칙을 충족하지 못합니다.
- 소비처가 `readonly`를 받지 못하면 빈 배열 상수를 쓰지 않고 경계에서 `[]`로 채웁니다.
- 채우는 위치는 5.2가 정합니다.

참고: [MDN: ?? 연산자](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing),
[Rust 문서: 해시 맵 조회의 `unwrap_or(0)`, `or_insert(0)`](https://doc.rust-lang.org/book/ch08-03-hash-maps.html),
[MDN: `Map.getOrInsert()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Map/getOrInsert).

**Incorrect 1 (`??`, `||`, 기본 매개변수 자리에 제품이 정한 값을 리터럴로 적습니다):**

```ts
const supportEmail = settings.supportEmail ?? "help@example.com";
const displayName = user.nickname || "-";
const buildPageRequest = (size = 10): PageRequest => {
	// …
};
```

**Correct 1 (이미 선언된 이름만 가리킵니다):**

```ts
const supportEmail = settings.supportEmail ?? support_email_default;
const displayName = user.nickname || empty_display_text;
const buildPageRequest = (size = pagination_default_page_size): PageRequest => ({page: pagination_default_page, size});
```

**Incorrect 2 (사실이 아닌 값으로 없음을 덮습니다):**

```ts
const changeRateText = formatSignedPercent(summary.changeRate ?? 0);
```

**Correct 2 (없음을 남기고 보이는 자리에서 한 번 가릅니다):**

```ts
const changeRateText = isNotNil(summary.changeRate) ? formatSignedPercent(summary.changeRate) : empty_display_text;
```

**Correct (조회가 만든 없음은 조회 바로 뒤에서 `0`으로 채웁니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 상태별 건수
//
// @desc  수정할 수 있는 상태마다 주문의 건수를 계산하며, 주문이 없는 상태의 건수는 0입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const statusCounts = editable_order_statuses.map((status) => ({status, count: orderCountByStatus.get(status) ?? 0}));
```
