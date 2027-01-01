---
layer: brief
checkedBy: `check.ts --rule 1.6`(훅을 하나도 부르지 않는 `use…` 함수)
---

# 순수 계산을 감싸는 화면 전용 훅 금지

순수 계산은 커스텀 훅으로 감싸지 않고, 상태, 컨텍스트, 훅 호출 순서를 캡슐화할 때만 `use<Capability>` 훅을 만듭니다.

화면 전용 계산, 정규화, 전송 값 조립이 순수 계산입니다.

```mermaid
flowchart LR
	q1{"상태, 컨텍스트, 훅 호출 순서를<br>실제로 캡슐화하는가?"} -- 아니요 --> r1("컴포넌트 안에 그대로.<br>다른 파일이 가져가면<br>_function 의 순수 함수")
	q1 -- 예 --> r2("커스텀 훅")
```

| 대상 | 처리 |
| --- | --- |
| 순수 계산 | `use` 접두사를 붙이지 않고 쓰는 컴포넌트 안에 둡니다. 테스트를 포함해 다른 파일이 가져갈 때만 `_function`으로 뺍니다 |
| 여러 쿼리를 합친 결과 | 값을 렌더하는 내용물이 `combine`을 소유합니다. 여러 파일이 같은 조합을 호출할 때만 `_hook`으로 옮깁니다 |
| 실제 커스텀 훅 | 기능을 나타내는 `use<Capability>`로 이름 짓습니다. `useData`, `useLogic`처럼 구현 범주만 적지 않습니다 |
| 생명주기가 있는 로직 | 분량을 줄이기 위한 추출은 허용하지 않습니다. 1.7을 따릅니다 |

함수 추출 여부는 typescript 3.3을 따릅니다.
배치는 1.3을 따릅니다.

참고: [React 문서: 커스텀 훅 재사용, 훅을 안 부르면 `use`를 안 붙이고 구체적인 용도로
짓습니다](https://react.dev/learn/reusing-logic-with-custom-hooks).

**Incorrect 1 (순수 지역 계산을 커스텀 훅으로 감쌉니다):**

```tsx
// page/products/media-upload-panel.tsx
import {useMediaUploadPayload} from "@/page/products/_hook/use-media-upload-payload";

export const MediaUploadPanel = (props: MediaUploadPanelProps) => {
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const mutationMediaSave = useMediaSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const mediaUploadPayload = useMediaUploadPayload(props.files);

	const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		if (mutationMediaSave.isPending) return;

		mutationMediaSave.mutate({data: mediaUploadPayload});
	};

	return (
		<Fragment>
			<Button disabled={mutationMediaSave.isPending} onClick={handleSaveButtonClick}>
				저장
			</Button>
			{saveErrorMessage !== null && <p className={clsx("mediaUploadPanel__error")}>{saveErrorMessage}</p>}
		</Fragment>
	);
};
```

```ts
// page/products/_hook/use-media-upload-payload.ts
export const useMediaUploadPayload = (files: File[]) => {
	return files.map((file) => ({name: file.name, size: file.size}));
};
```

**Correct 1 (순수 계산은 훅으로 감싸지 않고 핸들러에서 직접 합니다):**

```tsx
// page/products/media-upload-panel.tsx
export const MediaUploadPanel = (props: MediaUploadPanelProps) => {
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const mutationMediaSave = useMediaSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(formatSubmitErrorMessage(error));
			},
		},
	});

	const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		if (mutationMediaSave.isPending) return;

		mutationMediaSave.mutate({data: props.files.map((file) => ({name: file.name, size: file.size}))});
	};

	return (
		<Fragment>
			<Button disabled={mutationMediaSave.isPending} onClick={handleSaveButtonClick}>
				저장
			</Button>
			{saveErrorMessage !== null && <p className={clsx("mediaUploadPanel__error")}>{saveErrorMessage}</p>}
		</Fragment>
	);
};
```
