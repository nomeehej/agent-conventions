---
layer: brief
---

# 쓰지 않는 매개변수의 유지와 `_` 접두사

콜백과 프레임워크 계약의 매개변수는 쓰지 않아도 모두 적고 `_` 접두사를 붙입니다.
인라인 콜백도 같습니다.

```ts
const ignoreSelect: RowActions["onSelect"] = (_row) => {};
```

커링한 핸들러의 마지막 콜백과 매개변수를 하나도 쓰지 않는 구현에도 똑같이 적용합니다.
`MouseEventHandler`의 이벤트를 쓰지 않으면 `() =>` 대신 `(_event) =>`로 받습니다.
호출 자리에 바로 적는 인라인 콜백도 계약의 매개변수를 모두 적고 쓰지 않는 것에 `_`를 붙입니다.
TanStack Query의 `onSuccess`는 `() =>` 대신 `(_data, _variables, _onMutateResult, _context) =>`로 받습니다.
읽는 자리에서 어떤 매개변수가 있는지 보이게 하기 위해서입니다.

참고: [tsconfig 문서: noUnusedParameters](https://www.typescriptlang.org/tsconfig/#noUnusedParameters),
[Biome 문서: noUnusedFunctionParameters](https://biomejs.dev/linter/rules/no-unused-function-parameters/javascript/).

**Incorrect 1 (계약의 일부인 콜백 매개변수를 생략합니다):**

```ts
type LogSink = (message: string, level: "info" | "error") => void;

const noopLog: LogSink = () => {};
```

**Correct 1 (계약은 유지하고 쓰지 않는 매개변수만 `_`로 표시합니다):**

```ts
type LogSink = (message: string, level: "info" | "error") => void;

const noopLog: LogSink = (_message, _level) => {};
```

**Incorrect 2 (인라인 콜백이 계약의 매개변수를 모두 생략합니다):**

```ts
interface ProductSaveCallbacks {
	onSuccess?: (data: Product, variables: ProductSaveRequest, onMutateResult: unknown, context: unknown) => void;
}

const callbacks: ProductSaveCallbacks = {
	onSuccess: () => {
		void queryClient.invalidateQueries({queryKey: productListQueryKey()});
	},
};
```

**Correct 2 (인라인 콜백도 매개변수를 모두 적고 쓰지 않는 것에 `_`를 붙입니다):**

```ts
interface ProductSaveCallbacks {
	onSuccess?: (data: Product, variables: ProductSaveRequest, onMutateResult: unknown, context: unknown) => void;
}

const callbacks: ProductSaveCallbacks = {
	onSuccess: (_data, _variables, _onMutateResult, _context) => {
		void queryClient.invalidateQueries({queryKey: productListQueryKey()});
	},
};
```
