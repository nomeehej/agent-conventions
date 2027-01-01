---
layer: full
readWhen: 역할이 애매하거나 프레임워크가 정한 폴더, 파일 이름을 쓸 때
---

# 파일과 심볼의 역할별 이름 표기

파일과 단수 폴더는 `kebab-case`, 타입과 컴포넌트는 `PascalCase`입니다.
모듈 최상위의 불변 데이터 상수와 그 안의 키는 `snake_case`, 함수와 지역 값은 `camelCase`입니다.
외부 계약이 정한 이름과 키는 원래 표기를 둡니다.

파일과 심볼은 선언 문법이 아니라 역할에 맞게 이름 짓습니다.
`const`로 선언해도 함수, 훅, 스키마, API 결과, 요청 객체, 지역 파생값을 불변 데이터 상수로 보지 않습니다.

## 역할별 표기

| 자리 | 표기 |
| --- | --- |
| 파일 이름 | `kebab-case` |
| 폴더 이름 | `kebab-case` 단수. 프레임워크가 강제하는 이름과 활성화된 프레임워크 규약의 라우트 그룹 표기는 예외입니다 |
| 프레임워크 규약이 URL 구간 이름을 따르게 한 폴더 | 구간 이름 그대로 씁니다. `orders`처럼 복수여도 됩니다 |
| 타입, `interface`, 컴포넌트 | `PascalCase` |
| 모듈 스코프 불변 데이터 상수, 값 집합과 그 소유 하위 키 | `snake_case` |
| 그 외 변수, 함수, 함수를 값으로 담은 객체, 객체 키, 스키마 키, 타입 필드 | `camelCase` |

불변 데이터 상수는 한 번 선언해 같은 의미로 쓰는 리터럴, 기본값, 값 집합, 조회표입니다.
이름 앞의 `_`는 `kebab-case` 표기에 더하는 접두사입니다.
`_constant` 같은 역할 폴더에만 붙이고 파일에는 붙이지 않습니다.

## 이름의 기준

| 대상 | 이름 |
| --- | --- |
| 함수 | 3.9의 동사 접두사로 시작합니다 |
| 상수 | 주제 접두사와 `snake_case`로 종류를 드러냅니다. 한 단어 상수는 만들지 않습니다 |
| 함수 파일, 컴포넌트 파일 | 내보낸 이름. `format-usd.ts` → `formatUsd`, `chart-card.tsx` → `ChartCard` |
| 상수 파일 | 공유하는 주제. `api.ts` → `api_*` |
| 소유자마다 한두 개뿐인 역할의 파일 | 활성화된 프레임워크 규칙이 정하면 `<소유자>.<역할>.ts`로 씁니다. `order.route.ts`가 그 예입니다 |

## 외부 계약이 정한 이름

**외부 계약이 정한 이름과 키는 원래 표기를 유지합니다.**
API 응답, 요청, 생성 DTO, 라이브러리 인자, DOM 속성, 환경 변수와 모듈 상수에 담긴 외부 설정도 같습니다.

참고: [TS 코딩 가이드라인: 이름 표기](https://github.com/microsoft/TypeScript/wiki/Coding-guidelines),
[Angular 가이드: 파일 이름 하이픈과 식별자](https://angular.dev/style-guide#separate-words-in-file-names-with-hyphens).

**Incorrect 1 (불변 데이터 상수와 값 집합의 이름과 키를 `camelCase`로 적습니다):**

```ts
const retryPolicy = {
	maxAttempts: 3,
} as const;

const productStatus = {
	draft: "draft",
	waitingReview: "waiting_review",
	active: "active",
} as const;
```

**Correct 1 (불변 데이터 상수와 값 집합은 이름과 상수 키를 모두 `snake_case`로 적습니다):**

```ts
const retry_policy = {
	max_attempts: 3,
} as const;

const product_status = {
	draft: "draft",
	waiting_review: "waiting_review",
	active: "active",
} as const;
```

**Incorrect 2 (밖으로 나가는 키를 우리 표기로 바꿉니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청의 본문 생성
//
// @desc        양식에 입력된 값으로 상품 저장 요청의 본문을 생성하여 반환합니다.
// @constraint  서버의 계약에 정의된 필드는 category_id와 product_name입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildProductSaveBody = (values: ProductFormValues) => ({
	categoryId: values.categoryId,
	productName: values.name.trim(),
});
```

**Correct 2 (밖으로 나가는 키만 받는 쪽 표기를 그대로 씁니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 저장 요청의 본문 생성
//
// @desc        양식에 입력된 값으로 상품 저장 요청의 본문을 생성하여 반환합니다.
// @constraint  서버의 계약에 정의된 필드는 category_id와 product_name입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const buildProductSaveBody = (values: ProductFormValues) => ({
	category_id: values.categoryId,
	product_name: values.name.trim(),
});
```
