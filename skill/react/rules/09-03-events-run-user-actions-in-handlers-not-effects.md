---
layer: brief
---

# 사용자 액션의 핸들러 실행과 이펙트 분리

저장, 삭제 같은 사용자 액션은 상태로 올려 이펙트가 실행하게 하지 않고 핸들러에서 바로 실행합니다.

제출, 저장, 삭제, 닫기 같은 사용자 액션은 해당 핸들러 안에서 바로 실행합니다.
액션 자체를 상태로 올린 뒤 `useEffect`가 나중에 실행하게 만들지 않습니다.

참고: [React 문서: POST 요청 보내기](https://react.dev/learn/you-might-not-need-an-effect#sending-a-post-request),
[React 문서: 핸들러 간 공유](https://react.dev/learn/you-might-not-need-an-effect#sharing-logic-between-event-handlers).

**Incorrect 1 (사용자 액션을 상태 + 이펙트로 모델링합니다):**

```tsx
const mutationProductCreate = useProductCreate({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void navigate("/products");
		},
		onError: (error, _variables, _onMutateResult, _context) => {
			setSubmitErrorMessage(formatSubmitErrorMessage(error));
		},
	},
});

const [shouldSubmit, setShouldSubmit] = useState(false);

useEffect(function submitProduct() {
	if (!shouldSubmit) return;

	mutationProductCreate.mutate({data: buildProductCreateRequest(formValues)});
}, [mutationProductCreate, formValues, shouldSubmit]);

const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	if (mutationProductCreate.isPending) return;

	setShouldSubmit(true);
};

<Button disabled={mutationProductCreate.isPending} onClick={handleSaveButtonClick}>
	저장
</Button>;
```

**Correct 1 (사용자 액션은 핸들러 안에서 바로 실행합니다):**

```tsx
const mutationProductCreate = useProductCreate({
	mutation: {
		onSuccess: (_data, _variables, _onMutateResult, _context) => {
			void navigate("/products");
		},
		onError: (error, _variables, _onMutateResult, _context) => {
			setSubmitErrorMessage(formatSubmitErrorMessage(error));
		},
	},
});

const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
	if (mutationProductCreate.isPending) return;

	mutationProductCreate.mutate({data: buildProductCreateRequest(formValues)});
};

<Button disabled={mutationProductCreate.isPending} onClick={handleSaveButtonClick}>
	저장
</Button>;
```
