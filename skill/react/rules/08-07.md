---
layer: brief
checkedBy: Biome(13.1의 플러그인: 이름 없는 이펙트), `check.ts --rule 8.7`(이름 없는 이펙트, 역할만 말하는 이름, 자기 호출)
---

# 이펙트에 넘기는 함수의 이름

이펙트에는 `function watchProduct() {…}`처럼 하는 일을 동사로 시작해 이름 지은 함수를 넘깁니다.
본문이 부르는 함수와 같은 이름은 자기 자신을 부르므로 쓰지 않습니다.

이펙트 훅에는 하는 일을 이름으로 지은 `function` 식을 넘깁니다.
의존성 배열은 언제 실행되는지만 알려 주고 무엇을 하는지는 알려 주지 않습니다.
같은 배열을 쓰는 이펙트가 둘이면 이름 없이는 구분되지 않습니다.

## 이름과 형식

| 대상 | 기준 |
| --- | --- |
| 형식 | `useEffect(function watchProduct() { … }, [productId])`. 하는 일이 식 하나여도 블록으로 엽니다 |
| 이름 | 하는 일을 동사로 시작하고 맞추는 대상을 이어 적습니다. `watchProduct`, `focusPanel`이 그 예입니다 |
| 쓰지 않는 이름 | 실행 시점만 말하는 `runOnMount`, 역할만 말하는 `effect`, 핸들러의 `handle` 접두사 |
| 본문이 부르는 함수 | 이펙트의 이름과 다르게 짓습니다. 같으면 바깥 함수가 가려져 이펙트가 자기 자신을 끝없이 부릅니다 |
| 이름에 `And`가 필요함 | 서로 다른 일이므로 이펙트 둘로 나눕니다 |
| 정리 함수 | 이름 없는 화살표로 반환합니다. 이펙트의 이름이 무엇을 정리하는지 알려 줍니다 |

## 이름을 붙이지 않는 콜백

이름은 부른 함수와 인자가 하는 일을 알려 주지 않는 콜백에만 붙입니다.
React에서는 `useEffect`, `useLayoutEffect`, `useInsertionEffect`의 콜백이 해당합니다.
그 밖의 콜백은 화살표로 둡니다.

| 콜백 | 하는 일을 알려 주는 것 |
| --- | --- |
| `useEffectEvent`, `useMemo`, `useCallback`에 넘기는 함수 | 결과를 받는 `const`의 이름 |
| 해제해야 하는 리스너 | `handle*`로 선언한 `const`의 이름(9.1) |
| 라우트, 테스트, 이벤트 이름과 함께 넘기는 함수 | 첫 인자의 경로, 제목, 이벤트 이름 |
| `map`, `startTransition`, 상태 업데이터에 넘기는 함수 | 부른 함수의 이름 |

이름 없는 이펙트는 13.1의 플러그인이 잡습니다.
이름이 하는 일을 말하는지는 리뷰에서 확인합니다.

참고: [TkDodo: Simplifying useEffect](https://tkdodo.eu/blog/simplifying-use-effect),
[React 문서: 반응형 이펙트의 생명주기](https://react.dev/learn/lifecycle-of-reactive-effects),
[MDN: 이름 있는 함수 식](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/function).

**Incorrect 1 (이름이 없고 의존성도 같아 본문을 읽어야 두 이펙트가 구분됩니다):**

```tsx
const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

useEffect(() => {
	return subscribeToProductChanges(props.productId, (change) => handleProductChange(change));
}, [props.productId]);

useEffect(() => {
	document.title = `상품 ${props.productId}`;
}, [props.productId]);
```

**Correct 1 (하는 일을 이름으로 지어 첫 줄만 읽고 구분합니다):**

```tsx
const handleProductChange = useEffectEvent((change: ProductChange) => {
	props.onChange(change);
});

useEffect(function watchProduct() {
	return subscribeToProductChanges(props.productId, (change) => handleProductChange(change));
}, [props.productId]);

useEffect(function showProductTitle() {
	document.title = `상품 ${props.productId}`;
}, [props.productId]);
```

**Incorrect 2 (이펙트가 부르는 함수와 이름이 같아 자기 자신을 끝없이 부릅니다):**

```ts
const focusNameInput = () => {
	productNameInputRef.current?.focus();
	productNameInputRef.current?.select();
};

const handleNameEditButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	focusNameInput();
};

useEffect(function focusNameInput() {
	focusNameInput();
}, []);
```

**Correct 2 (이펙트의 이름을 부르는 함수와 다르게 짓습니다):**

```ts
const focusNameInput = () => {
	productNameInputRef.current?.focus();
	productNameInputRef.current?.select();
};

const handleNameEditButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	focusNameInput();
};

useEffect(function startWithNameInput() {
	focusNameInput();
}, []);
```

**Correct (정리 함수, 리스너, 트랜지션의 콜백은 화살표로 둡니다):**

```ts
const handleWindowKeyDown = (event: KeyboardEvent) => {
	if (event.key === "Escape") dialogRef.current?.close();
};

useEffect(function closeOnEscape() {
	window.addEventListener("keydown", handleWindowKeyDown);

	return () => window.removeEventListener("keydown", handleWindowKeyDown);
}, []);

const handleStatusFilterClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	startTransition(() => setStatusFilter("draft"));
};
```
