---
layer: brief
checkedBy: `check.ts --rule 3.2`(이름 붙인 함수의 인자 수와 이웃한 같은 타입. 객체 타입의 이름, 생성자, 훅에 넘긴 함수는 직접 확인)
---

# 복잡한 시그니처의 이름 붙인 객체 매개변수

매개변수가 셋을 넘거나 바꿔 넣어도 컴파일되는 인자가 이웃하면 이름 붙인 객체 타입 하나로 받습니다.
뜻이 같은 계약이 있으면 그것을 쓰고 새 `*Params`, `*Args`를 만들지 않습니다.
순서가 굳은 수학 함수와 React 프롭스는 제외합니다.

셋 이하여도 `page`, `pageSize`처럼 서로 바꿔 넣어도 컴파일되는 같은 타입 인자가 이웃하면 객체 하나로 묶습니다.
`clamp(value, max)`처럼 순서가 관례로 굳은 수학 함수는 위치 인자를 그대로 둡니다.
뜻이 같은 계약이 이미 있으면 그대로 쓰고 규칙을 지키려고 `*Params`나 `*Args`를 새로 만들지 않습니다.
객체 매개변수 타입은 파일 위쪽에 이름을 붙여 선언합니다.
받은 객체는 4.3에 따라 구조분해하지 않고 체인으로 읽습니다.
React 컴포넌트의 프롭스는 프레임워크 규칙이 정합니다.

참고: [Biome 문서: useMaxParams](https://biomejs.dev/linter/rules/use-max-params/javascript/),
[Google TS: 객체 매개변수와 호출부](https://google.github.io/styleguide/tsguide.html#comments-when-calling-a-function),
[clang-tidy: 뒤바뀌는 인자](https://clang.llvm.org/extra/clang-tidy/checks/bugprone/easily-swappable-parameters.html).

**Incorrect 1 (위치 인자가 넷이라 호출부에서 순서를 외워야 합니다):**

```ts
const fetchProductPage = (baseUrl: string, page: number, pageSize: number, keyword?: string): Promise<ProductPage> => {
	// …
};

fetchProductPage(api_base_url, urlParams.page, pagination_default_page_size, undefined);
```

**Correct 1 (매개변수를 객체로 묶고 그 타입을 파일 위쪽에 이름 붙여 선언합니다):**

```ts
// -----------------------------------------------------------------------------------------------------------------------------------------
// 상품 목록 한 페이지의 요청 조건
//
// page     1부터 시작하는 페이지 번호입니다.
// keyword  상품의 이름을 찾는 검색어입니다. 없는 경우, 전체 목록이 조회됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface ProductPageRequest {
	baseUrl: string;
	page: number;
	pageSize: number;
	keyword?: string;
}

const fetchProductPage = (request: ProductPageRequest): Promise<ProductPage> =>
	client.get(`${request.baseUrl}/products`, {
		params: {page: request.page, pageSize: request.pageSize, keyword: request.keyword},
	});

fetchProductPage({baseUrl: api_base_url, page: urlParams.page, pageSize: pagination_default_page_size});
```
