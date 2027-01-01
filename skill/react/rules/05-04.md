---
layer: full
readWhen: `ref`를 열거나 옮길 때
---

# 직접 제어에 필요한 `ref` 프롭의 공개 기준

`ref`는 사용처가 지금 포커스, 스크롤, 측정을 직접 제어할 때만 프롭으로 엽니다.

`ref`는 사용처가 포커스, 스크롤, 측정 등을 직접 제어해야 할 때만 엽니다.
현재 사용처가 없으면 미리 공개하지 않습니다.

```mermaid
flowchart LR
	q1{"사용처가 포커스, 스크롤,<br>측정을 직접 제어하는가?"} -- 예 --> q2{"명령 메서드 묶음을<br>공개하는가?"} -- 예 --> r3("useImperativeHandle 로<br>명령 계약 공개")
	q1 -- 아니요 --> r1("ref 프롭을 열지 않기")
	q2 -- 아니요 --> r2("DOM 요소를 가리키는 ref 프롭")
```

| 조건 | 처리 |
| --- | --- |
| React 19 이상만 지원함 | `forwardRef`로 감싸지 않고 `ref`를 일반 프롭으로 받습니다 |
| React 18 이하도 지원함 | `forwardRef` 계약을 유지합니다. 지원 버전을 바꾸지 않고 일괄 전환하지 않습니다 |
| `useImperativeHandle`로 명령 메서드를 공개함 | 계약 이름을 `<Owner>Handle`로 짓습니다 |
| DOM 요소를 직접 가리킴 | 별도 `Handle` 타입을 만들지 않습니다 |
| 외부 패키지 타입 제약으로 래퍼가 필요함 | comment 3.3에 따라 이유를 남깁니다 |

참고: [React 문서: `useImperativeHandle`](https://react.dev/reference/react/useImperativeHandle),
[React 19 발표: 프롭으로서의 `ref`](https://react.dev/blog/2024/12/05/react-19#ref-as-a-prop).

**Incorrect 1 (`ref` 계약이 필요 없는 단순 화면 컴포넌트에도 습관적으로 `ref`를 노출합니다):**

```tsx
import type {Ref} from "react";

export interface StatusBadgeProps {
	ref?: Ref<HTMLSpanElement>;
	label: string;
}

export const StatusBadge = (props: StatusBadgeProps) => {
	return <span ref={props.ref}>{props.label}</span>;
};
```

**Correct 1 (`ref`가 실제로 필요한 공개 API일 때만 React 19 방식으로 직접 받습니다):**

```tsx
import type {ChangeEventHandler, Ref} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput 컴포넌트의 프롭스
//
// ref    결과 목록에서 검색 입력으로 포커스를 이동하는 데 사용됩니다.
// label  화면에 표시할 공간이 없으므로, aria-label로만 전달됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SearchInputProps {
	ref?: Ref<HTMLInputElement>;
	label: string;
	value: string;
	onChange: ChangeEventHandler<HTMLInputElement>;
}

export const SearchInput = (props: SearchInputProps) => (
		<input
			ref={props.ref}
			aria-label={props.label}
			onChange={props.onChange}
			value={props.value}
		/>
	);
```

**Correct (`ref`가 실제 계약이 아닐 때는 일반 프롭만 둡니다):**

```tsx
export interface StatusBadgeProps {
	label: string;
}

export const StatusBadge = (props: StatusBadgeProps) => <span>{props.label}</span>;
```

**Correct (명령 메서드 묶음을 노출할 때만 `useImperativeHandle`과 `<Owner>Handle` 계약을 만듭니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// SearchInput 컴포넌트의 핸들
//
// focusAndSelect  결과 목록에서 검색 입력으로 포커스를 이동하고, 입력된 검색어를 선택합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface SearchInputHandle {
	focusAndSelect: () => void;
}

export interface SearchInputProps {
	ref?: Ref<SearchInputHandle>;
}

export const SearchInput = (props: SearchInputProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	useImperativeHandle(props.ref, () => ({
		focusAndSelect: () => {
			inputRef.current?.focus();
			inputRef.current?.select();
		},
	}));

	return <input ref={inputRef} className={clsx("searchInput__root")} aria-label="검색어" />;
};
```
