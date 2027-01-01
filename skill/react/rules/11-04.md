---
layer: full
readWhen: 모달을 여닫거나 모달을 연 요소가 사라질 때
---

# 모달을 여닫을 때의 포커스 이동과 복원

모달은 `<dialog>`를 `open` 속성이 아니라 `showModal()`로 열고 `close()`로 닫으며, 연 채로 언마운트하지 않습니다.
모달 라이브러리를 쓰면 빠진 동작만 더합니다.

모달은 `<dialog>`를 `showModal()`로 열고 `close()`로 닫습니다.
그러면 브라우저가 포커스를 안으로 옮기고, 뒤 화면의 조작을 막고, 닫을 때 연 요소로 포커스를 되돌립니다.
`open` 속성으로 열면 세 동작이 모두 빠집니다.

## 여닫는 방법

| 모달 | 열기 | 닫기 |
| --- | --- | --- |
| 내용이 늘 같은 모달 | `<dialog>`를 렌더해 두고 핸들러에서 `showModal()`을 부릅니다 | 핸들러에서 `close()`를 부릅니다 |
| 열 때마다 내용이나 입력이 새로 시작하는 모달, `NiceModal.create`로 만든 모달 | 열 때 마운트하고 `ref` 콜백에서 `open`이 아니면 `showModal()`을 부릅니다 | 핸들러에서 `close()`를 부르고 `onClose`에서 언마운트합니다 |

- 연 채로 언마운트하면 포커스가 `body`로 빠집니다. 닫기 버튼에서 마운트 상태를 바로 지우지 않습니다.
- `ref` 콜백의 정리 함수에서 `close()`를 부르지 않습니다.
  StrictMode가 콜백을 두 번 실행할 때 `close` 이벤트가 생겨 모달이 바로 닫힙니다.

## 포커스를 둘 요소

| 상황 | 요소 |
| --- | --- |
| 모달을 엶 | 안의 첫 조작 요소입니다. 브라우저가 옮깁니다 |
| 먼저 쓸 요소가 따로 있음 | `showModal()` 다음 줄에서 그 요소에 `focus()`를 부릅니다 |
| 삭제나 결제처럼 되돌리기 어려운 확인 | 취소 버튼입니다 |
| 내용이 길어 첫 조작 요소가 아래에 있음 | `tabIndex={-1}`을 지정한 제목입니다 |
| 모달을 닫음 | 연 요소입니다. 브라우저가 되돌립니다 |
| 모달을 연 요소가 사라짐 | 작업을 이어 갈 요소입니다. 예: `tabIndex={-1}`을 지정한 목록 제목. `close()` 다음 줄에서 옮깁니다 |

## 유의 사항

- `aria-labelledby`로 모달을 제목에 연결합니다.
- 렌더해 둔 모달에서 React의 `autoFocus`는 동작하지 않습니다. 처음 렌더할 때 한 번만 포커스를 옮기기 때문입니다.
- 모달 라이브러리를 쓰면 포커스 이동, 뒤 화면 차단, 포커스 복원을 라이브러리가 하는지 확인하고 빠진 동작만 더합니다.
- 라이브러리 모달을 닫은 뒤 다른 요소로 포커스를 옮길 때는 닫힘 완료 콜백에서 옮깁니다.
  MUI `Dialog`는 전환의 `onExited`입니다.
  닫는 핸들러에서 바로 옮기면 라이브러리가 연 요소로 다시 되돌립니다.

참고: [WAI-ARIA APG: 모달 대화상자 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/),
[MDN: dialog 요소](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog),
[HTML 표준: dialog 요소](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element).

**Incorrect 1 (`open` 속성으로 열어 포커스가 뒤 화면에 남습니다):**

```tsx
export const ProductGuideButton = () => {
	const titleId = useId();
	const [isGuideOpen, setIsGuideOpen] = useState(false);

	const handleGuideOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsGuideOpen(true);
	};

	const handleGuideCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		setIsGuideOpen(false);
	};

	return (
		<Fragment>
			<button type="button" onClick={handleGuideOpenButtonClick}>
				상품 등록 안내
			</button>

			<dialog open={isGuideOpen} aria-labelledby={titleId}>
				<h2 id={titleId}>상품 등록 안내</h2>
				<button type="button" onClick={handleGuideCloseButtonClick}>
					닫기
				</button>
			</dialog>
		</Fragment>
	);
};
```

**Correct 1 (`showModal()`로 열고 `close()`로 닫습니다):**

```tsx
export const ProductGuideButton = () => {
	const titleId = useId();
	const dialogRef = useRef<HTMLDialogElement>(null);

	const handleGuideOpenButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		dialogRef.current?.showModal();
	};

	const handleGuideCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		dialogRef.current?.close();
	};

	return (
		<Fragment>
			<button type="button" onClick={handleGuideOpenButtonClick}>
				상품 등록 안내
			</button>

			<dialog ref={dialogRef} aria-labelledby={titleId}>
				<h2 id={titleId}>상품 등록 안내</h2>
				<button type="button" onClick={handleGuideCloseButtonClick}>
					닫기
				</button>
			</dialog>
		</Fragment>
	);
};
```

**Incorrect 2 (삭제한 행의 버튼이 사라져 포커스가 `body`로 빠집니다):**

```tsx
const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			dialogRef.current?.close();
		},
	},
});
```

**Correct 2 (모달을 닫고 목록 제목으로 포커스를 옮깁니다):**

```tsx
const mutationProductRemove = useProductRemove({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			dialogRef.current?.close();
			props.listTitleRef.current?.focus();
		},
	},
});
```

**Incorrect 3 (닫기 버튼이 모달을 바로 언마운트해 포커스가 `body`로 빠집니다):**

```tsx
export const ProductMemoModal = (props: ProductMemoModalProps) => {
	const titleId = useId();

	const handleCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		props.onClose();
	};

	const showModalOnMount = (dialog: HTMLDialogElement | null) => {
		if (dialog !== null && !dialog.open) dialog.showModal();
	};

	return (
		<dialog ref={showModalOnMount} aria-labelledby={titleId} onClose={props.onClose}>
			<h2 id={titleId}>상품 메모</h2>
			<ProductMemoForm productId={props.productId} />
			<button type="button" onClick={handleCloseButtonClick}>
				닫기
			</button>
		</dialog>
	);
};
```

**Correct 3 (`close()`로 닫고 `onClose`에서 언마운트합니다):**

```tsx
export const ProductMemoModal = (props: ProductMemoModalProps) => {
	const titleId = useId();

	const handleCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (event) => {
		event.currentTarget.closest("dialog")?.close();
	};

	const showModalOnMount = (dialog: HTMLDialogElement | null) => {
		if (dialog !== null && !dialog.open) dialog.showModal();
	};

	return (
		<dialog ref={showModalOnMount} aria-labelledby={titleId} onClose={props.onClose}>
			<h2 id={titleId}>상품 메모</h2>
			<ProductMemoForm productId={props.productId} />
			<button type="button" onClick={handleCloseButtonClick}>
				닫기
			</button>
		</dialog>
	);
};
```
