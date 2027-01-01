---
layer: brief
---

# 핸들러와 래퍼 프롭스 타입의 기존 계약 재사용

핸들러 타입은 기존 계약에서 가져와 커링 팩토리의 반환 타입에 React 별칭을 적습니다.
`ui` 래퍼를 쓰는 곳은 라이브러리 타입이 아니라 래퍼의 `ButtonProps`를 참조합니다.

React 핸들러와 래퍼 프롭스의 타입은 기존 계약에서 가져옵니다.
타입을 붙이는 기본 위치는 typescript 1.3을 따릅니다.

| 자리 | 타입 출처 |
| --- | --- |
| 커링 팩토리가 반환하는 핸들러 | `MouseEventHandler<...>` 같은 React 별칭을 팩토리 반환 타입에 적습니다 |
| `component/ui` 래퍼 사용처 | 내부 라이브러리의 원본 타입 대신 래퍼가 내보낸 `ButtonProps`처럼 `<래퍼 이름>Props`를 가져옵니다 |

팩토리가 반환하는 함수의 반환 타입을 생략하면 안쪽 매개변수가 암시적 `any`가 됩니다.
팩토리가 반환하는 함수에는 React의 문맥 타입이 붙지 않기 때문입니다.
`query.select` 같은 훅 옵션의 일회성 문맥 콜백은 대상이 아닙니다.
React 핸들러 구현이 아니기 때문입니다.

참고: [React 문서: TypeScript의 DOM 이벤트 타입](https://react.dev/learn/typescript#typing-dom-events).

**Incorrect 1 (팩토리 반환 타입을 적지 않아 이벤트가 암시적 `any`가 됩니다):**

```ts
const handleRowSelectToggle = (rowId: string) => (event) => {
	event.preventDefault();
	toggleSelection(rowId);
};
```

**Correct 1 (팩토리 반환 타입을 기존 별칭으로 고정합니다):**

```ts
import type {MouseEventHandler} from "react";

const handleRowSelectToggle =
	(rowId: string): MouseEventHandler<HTMLButtonElement> =>
	(event) => {
		event.preventDefault();
		toggleSelection(rowId);
	};
```

**Incorrect 2 (래퍼를 쓰면서 라이브러리 원본 프롭스를 참조합니다):**

```ts
import type {ButtonProps as MuiButtonProps} from "@mui/material";

const handleSubmitButtonClick: MuiButtonProps["onClick"] = (event) => {
	event.preventDefault();
};
```

**Correct 2 (래퍼가 노출한 계약을 참조합니다):**

```ts
import type {ButtonProps} from "@/component/ui/button/button";

const handleSubmitButtonClick: ButtonProps["onClick"] = (event) => {
	event.preventDefault();
};
```
