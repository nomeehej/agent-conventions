---
layer: full
readWhen: 래퍼의 DOM 속성을 열 때
---

# 래퍼의 DOM 속성을 여는 세 단계 순서

DOM 속성은 `extends <요소>HTMLAttributes`, 충돌하는 이름만 `Omit`, 전달할 것만 선언의 순서로 엽니다.

래퍼의 DOM 속성은 아래 세 단계를 차례로 시도해 엽니다.
같은 요소로 `{...props}`를 전달하는 래퍼는 1, 2단계 중 컴파일되는 형태를 씁니다.
공개할 계약은 3.2로 정합니다.

## 판단 기준

```mermaid
flowchart LR
	q1{"DOM 계약과<br>호환되는가?"} -- 아니요 --> q2{"부딪히는 이름만<br>빼면 되는가?"} -- 아니요 --> r3("3단계. 전달할<br>DOM 프롭만 선언")
	q1 -- 예 --> r1("1단계. extends로<br>그대로 상속")
	q2 -- 예 --> r2("2단계. 그 이름만 Omit으로 빼고<br>인덱스 접근으로 다시 열기")
```

1. `extends <요소>HTMLAttributes<T>`
2. `extends Omit<<요소>HTMLAttributes<T>, "size">`로 충돌하는 이름만 빼고 인덱스 접근으로 다시 엽니다
3. `extends` 없이 전달할 DOM 프롭만 선언합니다

## 요소 타입과 충돌 처리

| 상황 | 처리 |
| --- | --- |
| 전용 타입이 있는 요소 | 버튼은 `ButtonHTMLAttributes`, 입력은 `InputHTMLAttributes`, 셀은 `TdHTMLAttributes`를 씁니다. `HTMLAttributes`만 쓰면 `disabled`, `type`, `colSpan` 같은 전용 속성을 잃습니다 |
| 전용 타입이 없는 요소 | `tr`처럼 전용 타입이 없을 때만 `HTMLAttributes`를 씁니다 |
| 호환되는 좁히기 | `string`을 문자열 리터럴 유니언으로 좁히면 1단계가 컴파일됩니다. 숫자 `size`를 문자열 크기 이름으로 바꾸면 2단계가 필요합니다 |
| 요소 타입이 다름 | 겉은 `div`, 이벤트 대상은 `input`이면 `Omit`만으로 해결하지 않습니다. 필요한 DOM 프롭을 `string`, `ChangeEventHandler<HTMLInputElement>` 같은 플랫폼 타입으로 적습니다 |

## 유의 사항

- `value`, `onChange`처럼 DOM이 정한 이름은 라이브러리 고유 계약이 아닙니다.
- `style`의 사용 여부는 css 3.6을 따릅니다.
  `HTMLAttributes`를 상속하면 `style`도 열리기 때문입니다.

참고: [TypeScript 위키: 교차 타입보다
인터페이스](https://github.com/microsoft/TypeScript/wiki/Performance#preferring-interfaces-over-intersections),
[React TypeScript Cheatsheet: HTML 요소
감싸기](https://react-typescript-cheatsheet.netlify.app/docs/basic/getting-started/patterns_by_usecase/).

**Incorrect 1 (프롭 타입 하나의 충돌 때문에 DOM 속성 전체를 제외합니다):**

```tsx
export interface ButtonProps {
	className?: string;
	children?: ReactNode;
	color?: MuiButtonProps["color"];
	disabled?: MuiButtonProps["disabled"];
	onClick?: MouseEventHandler<HTMLButtonElement>;
}
```

**Correct 1 (1단계. 같은 이름의 프롭도 호환되면 그대로 상속합니다):**

```tsx
import {Button as MuiButton} from "@mui/material";
import type {ButtonProps as MuiButtonProps} from "@mui/material";
import {clsx} from "clsx";
import type {ButtonHTMLAttributes} from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	color?: MuiButtonProps["color"];
}

export const Button = (props: ButtonProps) => <MuiButton {...props} className={clsx("button__root", props.className)} />;
```

**Correct (2단계. 호환되지 않는 정렬 프롭만 빼고 다시 엽니다):**

```tsx
import {TableCell as MuiTableCell} from "@mui/material";
import type {TableCellProps as MuiTableCellProps} from "@mui/material";
import {clsx} from "clsx";
import type {TdHTMLAttributes} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// TableCell 컴포넌트의 프롭스
//
// @constraint  MUI의 align에는 td 요소의 타입에 없는 inherit이 포함되므로, DOM 속성의 align을 제외하고 다시 선언합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> {
	align?: MuiTableCellProps["align"];
	padding?: MuiTableCellProps["padding"];
}

export const TableCell = (props: TableCellProps) => <MuiTableCell {...props} className={clsx("tableCell__root", props.className)} />;
```

**Correct (3단계. 요소 타입이 달라 필요한 프롭만 선언합니다):**

```tsx
import {TextField as MuiTextField} from "@mui/material";
import type {TextFieldProps as MuiTextFieldProps} from "@mui/material";
import {clsx} from "clsx";
import type {ChangeEventHandler} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// TextField 컴포넌트의 프롭스
//
// @constraint  className은 바깥의 div에, 이벤트는 안쪽의 input에 전달되므로, 한 요소의 타입을 상속하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface TextFieldProps {
	label: string;
	className?: string;
	id?: string;
	value: string;
	onChange: ChangeEventHandler<HTMLInputElement>;
	error?: MuiTextFieldProps["error"];
}

export const TextField = (props: TextFieldProps) => (
		<MuiTextField
			className={clsx("textField__root", props.className)}
			id={props.id}
			label={props.label}
			value={props.value}
			onChange={props.onChange}
			error={props.error}
		/>
	);
```
