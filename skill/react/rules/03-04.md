---
layer: full
readWhen: 래퍼가 프롭을 전달할 때
---

# 래퍼 형태 선택과 `{...props}` 전달 조건

`{...props}`는 안쪽 요소가 하나이고 자기 프롭이 없고 DOM 속성을 `extends`로 열 때만 쓰며, 그 밖에는 하나씩 전달합니다.

기본은 프롭을 이름으로 하나씩 전달하는 방식입니다.
`{...props}`는 아래 세 조건을 **모두** 만족할 때만 씁니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"안쪽 요소가<br>하나인가?"} -- 예 --> q2{"선언한 프롭을<br>안쪽이 전부 받는가?"} -- 예 --> q3{"DOM 속성을<br>extends로 열 수 있는가?"} -- 예 --> r3("{...props}로 전달")
	q1 -- 아니요 --> r1("이름으로<br>하나씩 전달")
	q2 -- 아니요 --> r2("전달할 DOM 프롭만<br>선언해 이름으로 전달")
	q3 -- 아니요 --> r4("이름으로<br>하나씩 전달")
```

| 조건 | 확인 방법 |
| --- | --- |
| 안쪽 요소가 하나임 | 반환하는 JSX에 요소가 하나입니다 |
| 자기 프롭이 없음 | 선언한 프롭을 안쪽 컴포넌트가 전부 받습니다. 구분은 3.2를 따릅니다 |
| DOM 속성을 `extends`로 열 수 있음 | 3.3의 1, 2단계입니다 |

자기 프롭이 있으면 3.3의 3단계처럼 전달할 DOM 프롭만 선언하고 전부 이름으로 넘깁니다.
자기 프롭이 DOM에 새지 않는지 리뷰에서 확인합니다.
스프레드는 초과 프롭을 검사하지 않기 때문입니다.

## 계약 확장

| 계약이 커지는 상황 | 처리 |
| --- | --- |
| 라이브러리 프롭을 따라 래퍼 프롭이 계속 늘어남 | 우리 어휘로 계약을 다시 쓰고 라이브러리 어휘는 구현 안에 둡니다 |
| 그래도 프롭 수가 줄지 않음 | 4.1에 따라 쓰임새별 변형으로 나눕니다 |
| 안쪽 부품을 외부에서 조립해야 함 | `headerProps`, `buttonProps` 같은 내부 프롭 묶음을 만들지 않고 4.4에 따라 `children`으로 엽니다 |

참고: [React 문서: JSX 스프레드로 프롭
전달하기](https://react.dev/learn/passing-props-to-a-component#forwarding-props-with-the-jsx-spread-syntax).

**Incorrect 1 (자기 프롭까지 스프레드로 전달합니다):**

```tsx
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	icon: ReactNode;
}

export const IconButton = (props: IconButtonProps) => {
	return (
		<MuiButton {...props}>
			{props.icon}
			{props.children}
		</MuiButton>
	);
};
```

**Correct 1 (자기 프롭이 있으므로 프롭을 이름으로 전달합니다):**

```tsx
export interface IconButtonProps {
	className?: string;
	icon: ReactNode;
	label: string;
	disabled?: MuiButtonProps["disabled"];
	onClick?: MouseEventHandler<HTMLButtonElement>;
}

export const IconButton = (props: IconButtonProps) => (
		<MuiButton
			className={clsx("iconButton__root", props.className)}
			aria-label={props.label}
			disabled={props.disabled}
			onClick={props.onClick}
		>
			{props.icon}
		</MuiButton>
	);
```

**Correct (서로 다른 요소에 프롭을 이름으로 전달합니다):**

```tsx
export interface FieldProps {
	className?: string;
	label: string;
	helperText?: string;
	inputId: string;
	value: string;
	onChange: ChangeEventHandler<HTMLInputElement>;
}

export const Field = (props: FieldProps) => (
		<div className={clsx("field__root", props.className)}>
			<label className={clsx("field__label")} htmlFor={props.inputId}>
				{props.label}
			</label>
			<input id={props.inputId} value={props.value} onChange={props.onChange} />
			{props.helperText && <span className={clsx("field__helper")}>{props.helperText}</span>}
		</div>
	);
```

**Correct (세 조건을 모두 만족하여 스프레드로 전달합니다):**

```tsx
export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
	selected?: MuiTableRowProps["selected"];
}

export const TableRow = (props: TableRowProps) => (
		<MuiTableRow {...props} className={clsx("tableRow__root", props.className)} />
	);
```
