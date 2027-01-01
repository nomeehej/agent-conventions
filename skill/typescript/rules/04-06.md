---
layer: full
readWhen: 값 보조(중복 제거, 그룹, 복사, 집계, 정렬)를 새로 쓰거나 바꿀 때
---

# 값 보조 함수의 `es-toolkit` 우선 사용

값 보조 계산은 만들기 전에 `es-toolkit`에서 찾고 `lodash`는 새로 들이지 않습니다.
중복 제거, 그룹, 복사, 최대와 최소는 표준 메서드가 있어도 `es-toolkit`을 씁니다.
그 밖에 표준 메서드 하나로 끝나는 작업은 그대로 둡니다.

## 작업별 함수

| 작업 | 사용할 함수 |
| --- | --- |
| 중복 제거, 그룹 | `uniq`, `uniqBy`, `groupBy` |
| 차집합, 교집합, 합집합, 값 제외, 토글 | `difference`, `intersection`, `union`, `without`, `xor` |
| 정렬, 분할, 조건 분류, 반복 범위 | `sortBy`, `orderBy`, `chunk`, `partition`, `range` |
| 객체 복사, 깊은 비교 | `clone`, `cloneDeep`, `isEqual` |
| 필드 선택, 제외, 값 변환 | `pick`, `omit`, `mapValues` |
| 문자열 표기, HTML 이스케이프 | `camelCase`, `snakeCase`, `kebabCase`, `pascalCase`, `capitalize`, `escape` |
| 호출 빈도, 횟수, 결과 저장 | `debounce`, `throttle`, `once`, `memoize` |
| 집계, 범위 제한, 최대, 최소 | `sum`, `sumBy`, `mean`, `clamp`, `maxBy`, `minBy` |
| 빈 값, 타입 검사 | `isNil`, `isNotNil`, `isEmptyObject`, `isPlainObject` |
| 비동기 지연, 시간 제한, 재시도 | `delay`, `withTimeout`, `retry` |

표에 없어도 `es-toolkit` 문서에 같은 의미의 함수가 있으면 사용합니다.
다만 표에 없는 작업이 `map`, `filter`, `find`, `flat`, `at`, `Object.keys`처럼 표준 메서드 하나로 끝나면 그대로 둡니다.
표에 있는 작업은 `structuredClone`, `Object.groupBy` 같은 새 표준 메서드가 있어도 표를 따릅니다.

## 교체 전 확인

| 확인 사항 | 지킬 계약 |
| --- | --- |
| 이름은 같지만 제거 대상이 다름 | `filter(isNotNil)`을 씁니다. `filter((x) => x != null)`을 `compact`로 바꾸면 `0`, `""`, `false`도 사라지기 때문입니다 |
| 중복 제거 후 남는 항목과 순서 | `Map`은 마지막 항목과 키의 최초 삽입 순서, `uniqBy`는 첫 항목을 남깁니다. 배열을 뒤집어 교체할 때도 남는 항목과 결과 순서가 같은지 확인합니다 |
| 빈 목록의 최소, 최대 | `minBy`, `maxBy` 결과의 `undefined`만 검사합니다. 사전 `length` 검사와 값 추출용 중간 `map`은 제거합니다. 빈 목록의 `Math.min()`은 `Infinity`입니다. 큰 배열의 스프레드는 호출 스택을 넘길 수 있습니다 |
| 표준 메서드로 끝나지 않는 연산 | 직접 여러 줄로 구현하기 전에 `es-toolkit`에서 찾습니다 |

## 관련 규칙

- 4.7: 날짜
- 4.1: 정렬
- 4.2: `Set`, `Map`으로 처리하는 반복 조회

참고: [es-toolkit 문서: 소개(lodash와 비교한 크기와 속도)](https://es-toolkit.dev/intro.html),
[es-toolkit 문서: compact(falsy 값을 모두 제거)](https://es-toolkit.dev/reference/array/compact.html),
[es-toolkit 문서: minBy(빈 배열이면 undefined)](https://es-toolkit.dev/reference/array/minBy.html).

**Incorrect 1 (`es-toolkit`에 있는 함수를 손으로 다시 씁니다):**

```ts
const uniqueOwnerIds = ownerIds.filter((ownerId, index) => ownerIds.indexOf(ownerId) === index);
const uniqueCategories = [...new Set(points.map((point) => point.x))];
const productsByCategory = products.reduce<Record<string, Product[]>>((grouped, product) => {
	grouped[product.categoryId] = [...(grouped[product.categoryId] ?? []), product];
	return grouped;
}, {});
const draftFilter = JSON.parse(JSON.stringify(savedFilter)) as ProductFilter;
const searchKey = rawKey.replace(/([A-Z])/g, "_$1").toLowerCase();
const tickTimes = Array.from({length: tick_count}, (_unused, tickIndex) => formatTickTime(tickIndex));
```

**Correct 1 (`es-toolkit` 함수를 그대로 부릅니다):**

```ts
import {cloneDeep, groupBy, range, snakeCase, uniq} from "es-toolkit";

const uniqueOwnerIds = uniq(ownerIds);
const uniqueCategories = uniq(points.map((point) => point.x));
const productsByCategory = groupBy(products, (product) => product.categoryId);
const draftFilter = cloneDeep(savedFilter);
const searchKey = snakeCase(rawKey);
const tickTimes = range(tick_count).map((tickIndex) => formatTickTime(tickIndex));
```

**Incorrect 2 (빈 목록을 먼저 검사하고 중간 배열을 만들어 양 끝을 읽습니다):**

```ts
const calculateChartBounds = (points: readonly ChartPoint[]) => {
	const yValues = points.map((point) => point.y);
	if (yValues.length === 0) return undefined;

	return {min: Math.min(...yValues), max: Math.max(...yValues)};
};
```

**Correct 2 (빈 목록 판정을 `minBy`, `maxBy`의 결과로 합칩니다):**

```ts
import {maxBy, minBy} from "es-toolkit";

const calculateChartBounds = (points: readonly ChartPoint[]) => {
	const lowestPoint = minBy(points, (point) => point.y);
	const highestPoint = maxBy(points, (point) => point.y);
	if (lowestPoint === undefined || highestPoint === undefined) return undefined;

	return {min: lowestPoint.y, max: highestPoint.y};
};
```

**Correct (표준 메서드 하나로 끝나면 감싸지 않습니다):**

```ts
const activeProducts = products.filter((product) => product.status === "active");
const trimmedKeyword = keyword.trim();
```
