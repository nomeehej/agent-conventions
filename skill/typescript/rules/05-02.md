---
layer: full
readWhen: 같은 기본값을 둘 이상이 읽거나 경계에서 채우지 못할 때
---

# 경계에서 한 번 채우는 기본값

기본값은 필요할 때만, 값이 들어오는 경계에서 한 번 채웁니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"기본값이<br>필요한가?"} -- 예 --> q2{"경계에서<br>채울 수 있는가?"} -- 예 --> r2("경계에서 한 번 채움")
	q1 -- 아니요 --> r1("선택 값 그대로 소비")
	q2 -- 아니요 --> r3("사용처에 ?? 로 적음")
```

| 순서 | 판단과 처리 |
| --- | --- |
| 1. 기본값 없이 소비할 수 있는가 | `undefined`를 허용하면 `items?.map(…)`, 선택 값 비교는 `variant === "compact"`로 처리합니다 |
| 2. 경계에서 채울 수 있는가 | search 파라미터 파서의 `.withDefault(선언된 상수)`, 응답 매핑, 쿼리의 `select`에서 한 번 채웁니다. 아래에서는 선택 값과 `??`가 남지 않습니다 |
| 3. 경계에서 처리할 수 없는가 | 사용처에 `fetchProducts({pageSize: query.pageSize ?? pagination_default_page_size})`처럼 적습니다 |
| 4. 같은 기본값을 둘 이상의 사용처가 읽는가 | `pageSize` 대신 `effectivePageSize`처럼 정한 결과임을 드러내는 이름으로 한 번 받습니다. 사용처가 하나면 그대로 적습니다 |

## 없음의 출처별 처리

없음은 값마다 한 번 처리합니다.
경계는 없음이 어디서 왔는지에 따라 정합니다.
들어오는 자리에서 채울 수 있으면 채우고 채울 값이 없으면 보이는 자리까지 선택 값 그대로 넘깁니다.
그 사이의 함수와 컴포넌트는 없음을 다시 읽지 않습니다.

| 없음의 출처 | 한 번 처리하는 자리 | 방법 |
| --- | --- | --- |
| 서버 응답의 선택 필드, `null` 필드 | 쿼리의 `select`나 응답 매핑 | 목록과 정책 기본값은 채우고 `null`은 `undefined`로 바꿉니다 |
| search 파라미터, 폼 입력 | 파서 | `.withDefault(선언된 상수)`나 파싱 함수가 채웁니다 |
| 선택 프롭, 옵션 객체 | 그 컴포넌트나 함수 | 여러 함수가 같은 프롭을 읽으면 진입점에서 한 번 채워 넘깁니다 |
| `Map.get`, 인덱스 접근, `at`, `find` | 조회한 자리 | 빈 값이나 선언된 이름으로 채웁니다 |
| 채울 값이 없는 없음 | 렌더하는 자리 | 5.4에 따라 한 번 분기합니다 |

소비처가 배열을 요구하면 경계의 `select`가 `[]`로 채웁니다.

## 관련 규칙

- 5.1: 기본값 표현
- 3.8: 채운 기본값에 이름을 붙일지 정하는 기준

참고: [nuqs 문서: 기본값(Default values)](https://nuqs.dev/docs/basic-usage#default-values),
[Alexis King: Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/).

**Incorrect 1 (없어도 되는 값에 기본값을 채웁니다):**

```ts
const productIds = (responseProductSearch.data.rows ?? []).map((row) => row.id);
const isCompact = (variant ?? "default") === "compact";
```

**Correct 1 (그대로 비교하면 기본값이 필요 없습니다):**

```ts
const productIds = responseProductSearch.data.rows?.map((row) => row.id);
const isCompact = variant === "compact";
```

**Incorrect 2 (같은 기본값을 사용처마다 다시 채웁니다):**

```ts
fetchProducts({pageSize: query.pageSize ?? pagination_default_page_size});
setVisibleRowCount(query.pageSize ?? pagination_default_page_size);
```

**Correct 2 (값이 들어오는 경계에서 한 번 채워 이후 코드에서 기본값을 반복하지 않습니다):**

```ts
const urlParsers = {
	pageSize: parseAsInteger.withDefault(pagination_default_page_size),
};

const [query] = useQueryStates(urlParsers);

fetchProducts({pageSize: query.pageSize});
setVisibleRowCount(query.pageSize);
```
