---
layer: check
checkedBy: `check.ts --rule 5.3`
---

# JSX 안 로직의 이름 붙인 핸들러 분리

JSX 이벤트 프롭에는 호출 하나뿐이어도 인라인 화살표 대신 이름 붙인 핸들러를 넘깁니다.

JSX 이벤트 프롭에는 이름 붙인 핸들러 참조만 넘깁니다.
`(_event) => setIsOpen(true)`처럼 호출 하나뿐인 화살표도 핸들러로 뺍니다.
인라인 콜백이기 때문입니다.
추가 인자를 넘기려고 `onClick={(_event) => handleX(id)}` 같은 인라인 래퍼를 쓰지 않습니다.
그 자리는 9.2가 커링으로 정합니다.

참고: [React 문서: 이벤트 핸들러 추가하기](https://react.dev/learn/responding-to-events#adding-event-handlers).

**Incorrect 1 (분기와 비동기를 JSX 안에 숨깁니다):**

```tsx
const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void navigate("/products");
		},
		onError: (error, _variables, _onMutateResult, _context) => {
			setSubmitErrorMessage(formatSubmitErrorMessage(error));
		},
	},
});

<Button
	disabled={mutationProductRemove.isPending}
	onClick={(_event) => {
		if (!selectedProduct || mutationProductRemove.isPending) return;

		mutationProductRemove.mutate({params: {productId: selectedProduct.id}});
	}}
>
	삭제
</Button>;
```

**Correct 1 (로직을 이름 붙인 핸들러로 뺍니다):**

```tsx
import type {MouseEventHandler} from "react";

const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void navigate("/products");
		},
		onError: (error, _variables, _onMutateResult, _context) => {
			setSubmitErrorMessage(formatSubmitErrorMessage(error));
		},
	},
});

const handleRemoveProductButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	if (!selectedProduct || mutationProductRemove.isPending) return;

	mutationProductRemove.mutate({params: {productId: selectedProduct.id}});
};

<Button disabled={mutationProductRemove.isPending} onClick={handleRemoveProductButtonClick}>
	삭제
</Button>;
```

**Incorrect 2 (호출 하나뿐인 화살표도 JSX 안에 둡니다):**

```tsx
const [isOpen, setIsOpen] = useState(false);

<Button onClick={(_event) => setIsOpen(true)}>열기</Button>;
```

**Correct 2 (호출 하나뿐이어도 이름 붙인 핸들러로 뺍니다):**

```tsx
import type {MouseEventHandler} from "react";

const [isOpen, setIsOpen] = useState(false);

const handleOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	setIsOpen(true);
};

<Button onClick={handleOpenButtonClick}>열기</Button>;
```
